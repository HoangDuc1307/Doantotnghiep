import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InventoryInput, InventoryItem, InventoryService, NutritionFood, NutritionLinkMode, NutritionResolveResult } from '../../core/services/inventory.service';
import { ExpiryFilter, expiryDays } from '../../core/services/inventory-expiry';

interface FoodForm {
  name: string;
  quantity: string;
  unit: string;
  expiry_date: string;
  food_id: string | null;
  food_description: string | null;
}

interface ExpiryState {
  label: string;
  tone: 'muted' | 'danger' | 'warning' | 'fresh';
}

type FoodField = 'name' | 'quantity' | 'unit' | 'expiry_date';
type SortOrder = 'expiry' | 'newest' | 'name';
interface Feedback { message: string; tone: 'error' | 'success'; }

interface SpeechRecognitionAlternativeLike { transcript: string; }
interface SpeechRecognitionResultLike { 0: SpeechRecognitionAlternativeLike; isFinal?: boolean; length: number; [index: number]: SpeechRecognitionAlternativeLike; }
interface SpeechRecognitionEventLike { resultIndex?: number; results: ArrayLike<SpeechRecognitionResultLike>; }
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;
interface BarcodeDetectorLike {
  detect(video: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}
interface BarcodeDetectorCtor {
  new (options: { formats: string[] }): BarcodeDetectorLike;
}

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './inventory.component.html',
})
export class InventoryComponent {
  @ViewChild('foodNameInput') private foodNameInput?: ElementRef<HTMLInputElement>;
  @ViewChild('quickQuantityInput') private quickQuantityInput?: ElementRef<HTMLInputElement>;
  @ViewChild('addItemButton') private addItemButton?: ElementRef<HTMLButtonElement>;
  @Input() items: InventoryItem[] = [];
  @Input() loading = false;
  @Output() itemsChange = new EventEmitter<InventoryItem[]>();
  @Output() feedback = new EventEmitter<Feedback>();
  query = '';
  sortOrder: SortOrder = 'expiry';
  expiryFilter: ExpiryFilter = 'all';
  dialogOpen = false;
  editing: InventoryItem | null = null;
  saving = false;
  quantityDialogItem: InventoryItem | null = null;
  quickQuantity = '';
  quickQuantityError = '';
  savingQuantity = false;
  form: FoodForm = this.blankForm();
  fieldErrors: Partial<Record<FoodField, string>> = {};
  formError = '';
  nutritionResults: NutritionFood[] = [];
  nutritionCatalogResults: NutritionFood[] = [];
  selectedNutrition: NutritionFood | null = null;
  confirmedNutritionOutcomeId = '';
  nutritionLinkMode: NutritionLinkMode = 'auto';
  nutritionFoodState = '';
  private nutritionGeneration = 0;
  private nutritionSelectionToken: string | null = null;
  private nutritionLookupToken: string | null = null;
  private nutritionLookupName = '';
  nutritionOutcomeId = '';
  searchingNutrition = false;
  nutritionError = '';
  speechListening = false;
  speechMessage = '';
  private recognition: SpeechRecognitionLike | null = null;
  scanningBarcode = false;
  barcodeMessage = '';
  barcodeManual = '';
  private barcodeStream: MediaStream | null = null;
  private barcodeScanTimer: number | null = null;
  private dialogOpener: HTMLElement | null = null;
  private quantityOpener: HTMLElement | null = null;
  readonly units = ['món', 'g', 'kg', 'ml', 'lít', 'hộp', 'gói', 'chai', 'quả', 'bó', 'củ', 'lon', 'túi'];

  constructor(
    private readonly inventory: InventoryService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  get speechSupported(): boolean {
    return this.speechRecognitionCtor() !== null;
  }

  get visibleItems(): InventoryItem[] {
    const query = this.query.trim().toLocaleLowerCase('vi');
    return this.items
      .filter((item) => item.name.toLocaleLowerCase('vi').includes(query) && this.matchesExpiry(item, this.expiryFilter))
      .sort((left, right) => {
        if (this.sortOrder === 'name') return left.name.localeCompare(right.name, 'vi');
        if (this.sortOrder === 'expiry') return (expiryDays(left.expiry_date) ?? Infinity) - (expiryDays(right.expiry_date) ?? Infinity)
          || left.name.localeCompare(right.name, 'vi');
        return new Date(right.created_at).getTime() - new Date(left.created_at).getTime();
      });
  }

  get urgentCount(): number {
    return this.items.filter((item) => this.matchesExpiry(item, 'soon')).length;
  }

  get expiredCount(): number {
    return this.items.filter((item) => this.matchesExpiry(item, 'expired')).length;
  }

  applyExpiryFilter(filter: ExpiryFilter): void {
    this.expiryFilter = filter;
    this.query = '';
    this.changeDetector.markForCheck();
  }

  private matchesExpiry(item: InventoryItem, filter: ExpiryFilter): boolean {
    if (filter === 'all') return true;
    const days = expiryDays(item.expiry_date);
    return item.quantity > 0 && days !== null && (filter === 'expired' ? days < 0 : days >= 0 && days <= 3);
  }

  nutritionLinkLabel(item: InventoryItem): string {
    if (!item.food_id) return '';
    if (!['auto', 'selected'].includes(item.nutrition_link_status || '')
      || item.food_link_status === 'needs_confirmation') return 'Cần kiểm tra liên kết';
    if (item.food_validation_status !== 'validated' || item.food_energy_kcal_per_100g == null
      || !Number.isFinite(item.food_energy_kcal_per_100g) || item.food_energy_kcal_per_100g < 0 || item.food_energy_unit_unresolved
      || item.food_quality_flags?.length) return 'Chưa đủ dữ liệu calo';
    return 'Đã liên kết';
  }

  openCreate(): void {
    if (this.saving) return;
    this.dialogOpener = this.captureOpener();
    this.resetNutrition();
    this.nutritionFoodState = '';
    this.editing = null;
    this.form = this.blankForm();
    this.clearFormErrors();
    this.speechMessage = '';
    this.dialogOpen = true;
    this.focusFoodName();
  }

  openEdit(item: InventoryItem): void {
    if (this.saving) return;
    this.dialogOpener = this.captureOpener();
    this.resetNutrition();
    this.nutritionFoodState = '';
    this.editing = item;
    this.selectedNutrition = item.food_id ? {
      id: item.food_id, description: item.food_description || item.name,
      food_state: item.food_state, source: item.food_source,
      source_url: item.food_source_url, source_locator: item.food_source_locator,
      base_quantity: item.food_base_quantity, base_unit: item.food_base_unit,
      validation_status: item.food_validation_status,
      requires_inventory_confirmation: item.food_requires_inventory_confirmation ?? undefined,
      quality_flags: item.food_quality_flags, source_id: item.food_source_id, source_version: item.food_source_version,
      energy_kcal_per_100g: item.food_energy_kcal_per_100g ?? null,
      energy_unit_unresolved: item.food_energy_unit_unresolved,
    } : null;
    this.form = {
      name: item.name,
      quantity: String(item.quantity),
      unit: item.unit,
      expiry_date: item.expiry_date || '',
      food_id: item.food_id,
      food_description: item.food_description || null,
    };
    this.clearFormErrors();
    this.speechMessage = '';
    this.dialogOpen = true;
    this.focusFoodName();
  }

  duplicateItem(): void {
    if (!this.editing || this.saving) return;
    this.resetNutrition();
    const { name, unit } = this.editing;
    this.editing = null;
    this.form = { name, quantity: '1', unit, expiry_date: '', food_id: null, food_description: null };
    this.clearFormErrors();
    this.focusFoodName();
  }

  openQuantityDialog(item: InventoryItem): void {
    if (this.saving || this.savingQuantity) return;
    this.quantityOpener = this.captureOpener();
    this.quantityDialogItem = item;
    this.quickQuantity = String(item.quantity);
    this.quickQuantityError = '';
    requestAnimationFrame(() => this.quickQuantityInput?.nativeElement.select());
  }

  closeQuantityDialog(): void {
    if (this.savingQuantity) return;
    this.quantityDialogItem = null;
    this.restoreFocus(this.quantityOpener);
    this.quantityOpener = null;
  }

  closeDialog(): void {
    if (this.saving) return;
    this.resetNutrition();
    this.speechShouldContinue = false;
    if (this.speechListening) this.recognition?.stop();
    this.stopBarcodeScan();
    this.speechMessage = '';
    this.barcodeMessage = '';
    this.dialogOpen = false;
    this.restoreFocus(this.dialogOpener);
    this.dialogOpener = null;
  }

  private captureOpener(): HTMLElement | null {
    return document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  private restoreFocus(opener: HTMLElement | null): void {
    const fallback = this.addItemButton?.nativeElement ?? null;
    const target = opener?.isConnected ? opener : fallback?.isConnected ? fallback : null;
    if (target) requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }

  ngOnDestroy(): void {
    this.resetNutrition();
    this.dialogOpen = false;
    this.stopBarcodeScan();
    this.speechShouldContinue = false;
    if (this.speechListening) this.recognition?.stop();
  }

  private speechShouldContinue = false;

  toggleSpeechInput(): void {
    if (this.speechListening) {
      this.speechShouldContinue = false;
      this.speechListening = false;
      this.recognition?.stop();
      this.speechMessage = this.speechMessage.startsWith('Đang nghe')
        ? 'Đã dừng nghe. Kiểm tra lại tên/số lượng trước khi lưu.'
        : this.speechMessage;
      return;
    }
    if (this.saving) return;
    const ctor = this.speechRecognitionCtor();
    if (!ctor) {
      this.speechMessage = 'Trình duyệt này không hỗ trợ nhập giọng nói. Bạn vẫn có thể gõ tên thủ công.';
      return;
    }
    try {
      const recognition = new ctor();
      recognition.lang = 'vi-VN';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < event.results.length; i++) {
          const text = event.results[i]?.[0]?.transcript ?? '';
          if (event.results[i]?.isFinal) finalText += text;
          else interimText += text;
        }
        const finalClean = finalText.trim().replace(/\s+/g, ' ');
        const interimClean = interimText.trim().replace(/\s+/g, ' ');
        if (finalClean) {
          this.applySpeechTranscript(finalClean);
        } else if (interimClean) {
          this.speechMessage = `Đang nghe: "${interimClean.slice(0, 120)}". Bấm "Dừng" khi nói xong.`;
        } else {
          this.speechMessage = 'Đang nghe... Bấm "Dừng" khi bạn nói xong.';
        }
        this.changeDetector.markForCheck();
      };
      recognition.onerror = (event) => {
        if (event.error === 'aborted' && !this.speechShouldContinue) return;
        if (event.error === 'no-speech') {
          this.speechMessage = 'Chưa nghe rõ. Bạn có thể nói tiếp hoặc bấm "Dừng" rồi thử lại.';
          this.changeDetector.markForCheck();
          return;
        }
        this.speechShouldContinue = false;
        this.speechMessage = event.error === 'not-allowed'
          ? 'Cần cấp quyền micro để nhập giọng nói. Bạn có thể gõ tên thủ công.'
          : 'Không nhận diện được giọng nói. Vui lòng thử lại hoặc gõ tên.';
        this.changeDetector.markForCheck();
      };
      recognition.onend = () => {
        if (this.speechShouldContinue && this.recognition) {
          try {
            this.recognition.start();
            return;
          } catch {
            // fall through to stopped state
          }
        }
        this.speechListening = false;
        this.recognition = null;
        this.speechShouldContinue = false;
        this.changeDetector.markForCheck();
      };
      this.recognition = recognition;
      this.speechListening = true;
      this.speechShouldContinue = true;
      this.speechMessage = 'Đang nghe... Bấm "Dừng" khi bạn nói xong. Ví dụ: "2 quả trứng gà" hoặc "trứng gà 2 quả".';
      recognition.start();
    } catch {
      this.speechListening = false;
      this.speechShouldContinue = false;
      this.recognition = null;
      this.speechMessage = 'Không thể bật micro. Vui lòng gõ tên thực phẩm.';
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.quantityDialogItem) this.closeQuantityDialog();
    else this.closeDialog();
  }

  onModalKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const modal = event.currentTarget as HTMLElement | null;
    if (!modal || typeof modal.querySelectorAll !== 'function') return;
    const focusables = Array.from(modal.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'
    )).filter((el) => el.getClientRects().length > 0);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey) {
      if (document.activeElement === first || !modal.contains(document.activeElement)) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  focusFormControl(event: PointerEvent): void {
    const control = event.target;
    if (control instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(control.tagName)) {
      control.focus({ preventScroll: true });
    }
  }

  selectInputText(event: FocusEvent): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) window.setTimeout(() => input.select(), 0);
  }

  clearFieldError(field: FoodField): void {
    if (this.fieldErrors[field]) {
      const errors = { ...this.fieldErrors };
      delete errors[field];
      this.fieldErrors = errors;
    }
    this.formError = '';
  }

  async saveItem(event: Event): Promise<void> {
    event.preventDefault();
    if (this.saving || this.searchingNutrition) return;
    if (this.confirmedNutritionOutcomeId && this.nutritionSelectionToken !== this.inventory.getToken()) {
      this.formError = 'Phiên đăng nhập đã thay đổi. Vui lòng tra cứu và chọn lại hồ sơ.';
      return;
    }
    this.clearFormErrors();

    const name = this.form.name.trim();
    const quantityText = this.form.quantity.trim();
    const quantity = Number(quantityText.replace(',', '.'));
    const unit = this.form.unit.trim();
    const errors: Partial<Record<FoodField, string>> = {};

    if (!name) errors.name = 'Nhập tên thực phẩm.';
    else if (name.length > 120) errors.name = 'Tên thực phẩm không được vượt quá 120 ký tự.';

    const quantityError = this.quantityErrorFor(quantityText, quantity);
    if (quantityError) errors.quantity = quantityError;

    if (!unit) errors.unit = 'Nhập hoặc chọn đơn vị.';
    else if (unit.length > 30) errors.unit = 'Đơn vị không được vượt quá 30 ký tự.';

    if (Object.keys(errors).length > 0) {
      this.fieldErrors = errors;
      this.formError = 'Vui lòng sửa các trường được báo lỗi bên dưới.';
      this.changeDetector.markForCheck();
      const firstInvalid = (['name', 'quantity', 'unit'] as const).find((field) => errors[field]);
      if (firstInvalid) document.querySelector<HTMLInputElement>(`[name="${firstInvalid === 'name' ? 'foodName' : firstInvalid}"]`)?.focus();
      return;
    }

    this.saving = true;
    const payload: InventoryInput = { name, quantity, unit, expiry_date: this.form.expiry_date || null, food_id: this.form.food_id };
    if (this.confirmedNutritionOutcomeId) {
      payload.nutrition_link_mode = 'selected';
      payload.nutrition_outcome_id = this.confirmedNutritionOutcomeId;
    } else if (this.nutritionLinkMode === 'none') {
      payload.nutrition_link_mode = 'none';
      payload.food_id = null;
    } else if (!this.editing || this.form.food_id !== this.editing.food_id) {
      payload.nutrition_link_mode = 'auto';
    }
    const editing = this.editing;

    try {
      const saved = editing ? await this.inventory.update(editing.id, payload) : await this.inventory.create(payload);
      this.dialogOpen = false;
      this.nutritionGeneration++;
      this.items = this.mergeSavedItem(saved);
      this.itemsChange.emit(this.items);
      this.feedback.emit({
        message: saved.pendingSync
          ? (editing ? 'Đã lưu thay đổi tạm trên máy. Sẽ tự đồng bộ khi có mạng.' : 'Đã lưu tạm trên máy. Sẽ tự đồng bộ khi có mạng.')
          : (editing ? 'Đã lưu thay đổi.' : 'Đã thêm thực phẩm vào kho.'),
        tone: 'success',
      });
    } catch (error) {
      this.formError = this.errorMessage(error);
    } finally {
      this.saving = false;
      this.changeDetector.markForCheck();
    }
  }

  async saveQuickQuantity(event: Event): Promise<void> {
    event.preventDefault();
    const item = this.quantityDialogItem;
    if (!item) return;
    const quantityText = this.quickQuantity.trim();
    const quantity = Number(quantityText.replace(',', '.'));
    const error = this.quantityErrorFor(quantityText, quantity);
    if (error) {
      this.quickQuantityError = error;
      this.changeDetector.markForCheck();
      return;
    }

    this.savingQuantity = true;
    this.quickQuantityError = '';
    try {
      const updated = await this.inventory.update(item.id, {
        name: item.name,
        quantity,
        unit: item.unit,
        expiry_date: item.expiry_date,
        food_id: item.food_id,
      });
      this.items = this.items.map((entry) => entry.id === updated.id ? updated : entry);
      this.itemsChange.emit(this.items);
      this.quantityDialogItem = null;
      this.feedback.emit({ message: `Đã cập nhật số lượng ${item.name}.`, tone: 'success' });
    } catch (error) {
      this.quickQuantityError = this.errorMessage(error);
    } finally {
      this.savingQuantity = false;
      this.changeDetector.markForCheck();
    }
  }

  async deleteItem(item: InventoryItem): Promise<void> {
    if (!window.confirm(`Xóa “${item.name}” khỏi kho?`)) return;
    try {
      await this.inventory.remove(item.id);
      this.items = this.items.filter((entry) => entry.id !== item.id);
      this.itemsChange.emit(this.items);
      this.feedback.emit({ message: `Đã xóa ${item.name} khỏi kho.`, tone: 'success' });
      this.changeDetector.markForCheck();
    } catch (error) {
      this.feedback.emit({ message: this.errorMessage(error), tone: 'error' });
    }
  }

  expiryState(value: string | null): ExpiryState {
    if (!value) return { label: 'Chưa có ngày', tone: 'muted' };
    const days = expiryDays(value);
    if (days === null) return { label: 'Ngày không hợp lệ', tone: 'muted' };
    if (days < 0) return { label: 'Đã hết hạn', tone: 'danger' };
    if (days <= 3) return { label: days === 0 ? 'Hết hạn hôm nay' : `Còn ${days} ngày`, tone: 'warning' };
    const [year, month, day] = value.slice(0, 10).split('-');
    return { label: `HSD ${day}/${month}/${year}`, tone: 'fresh' };
  }

  onFoodNameChange(): void {
    this.clearFieldError('name');
    this.form = { ...this.form, food_id: null, food_description: null };
    this.resetNutrition();
    this.barcodeMessage = '';
  }

  onNutritionStateChange(): void {
    this.form = { ...this.form, food_id: null, food_description: null };
    this.resetNutrition();
  }

  clearNutrition(): void {
    this.form = { ...this.form, food_id: null, food_description: null };
    this.resetNutrition('none');
    this.barcodeMessage = '';
  }

  private resetNutrition(mode: NutritionLinkMode = 'auto'): void {
    this.nutritionGeneration++;
    this.nutritionResults = [];
    this.nutritionCatalogResults = [];
    this.nutritionError = '';
    this.nutritionOutcomeId = '';
    this.confirmedNutritionOutcomeId = '';
    this.selectedNutrition = null;
    this.nutritionSelectionToken = null;
    this.nutritionLookupToken = null;
    this.nutritionLookupName = '';
    this.nutritionLinkMode = mode;
    this.searchingNutrition = false;
  }

  nutritionEnergyAvailable(food: NutritionFood): boolean {
    return typeof food.energy_kcal_per_100g === 'number' && Number.isFinite(food.energy_kcal_per_100g)
      && food.energy_kcal_per_100g >= 0 && food.energy_unit_unresolved !== true
      && !/energy_unit_unresolved|energy_metadata_unit_erratum_interpreted_not_official/.test(String(food.quality_flags || ''))
      && Number(food.base_quantity) === 100 && food.base_unit === 'g';
  }

  nutritionNeedsReview(food: NutritionFood): boolean {
    return food.catalog_only === true || food.validation_status !== 'validated' || food.requires_inventory_confirmation !== false
      || (Array.isArray(food.quality_flags) ? food.quality_flags.length > 0 : !!food.quality_flags?.trim())
      || !food.source?.trim() || !(food.source_id || food.source_code) || !food.source_version
      || !this.nutritionSourceUrl(food) || !food.source_locator?.trim()
      || !food.food_state || ['unknown', 'not_explicitly_specified'].includes(food.food_state) || !this.nutritionEnergyAvailable(food);
  }

  nutritionStateLabel(state?: string | null): string {
    switch (state) {
      case 'raw': return 'Sống';
      case 'cooked': return 'Đã nấu';
      case 'fresh': return 'Tươi';
      case 'not_explicitly_specified':
      case null:
      case undefined:
      case '': return 'Nguồn chưa nêu rõ';
      default: return 'Chưa xác định';
    }
  }

  nutritionQualityLabel(food: NutritionFood): string {
    const flags = String(food.quality_flags || '');
    const notes: string[] = [];
    if (/energy_unit_unresolved|energy_metadata_unit_erratum_interpreted_not_official/.test(flags)) {
      notes.push('Đơn vị năng lượng chưa được xác minh; chưa dùng để tính kcal.');
    }
    if (flags.includes('carbohydrate_definition_inconsistent')) {
      notes.push('Nguồn mô tả chất bột đường chưa thống nhất.');
    }
    if (flags.includes('source_not_verified')) notes.push('Nguồn dữ liệu chưa được kiểm chứng.');
    return notes.join(' ') || 'Nguồn có lưu ý chất lượng; cần kiểm tra tài liệu trước khi sử dụng.';
  }

  nutritionSourceUrl(food: NutritionFood): string | null {
    try {
      const url = new URL(food.source_url || '');
      return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  }

  private setNutritionCandidates(result: NutritionResolveResult): void {
    this.nutritionResults = result.candidates.filter((food) => !food.catalog_only);
    const sourceIds = new Set(this.nutritionResults.flatMap((food) => [food.source_id, food.source_code].filter(Boolean)));
    const staged = [...(result.catalogCandidates || []), ...result.candidates.filter((food) => food.catalog_only)];
    this.nutritionCatalogResults = [...new Map(staged
      .filter((food) => !sourceIds.has(food.source_id || food.source_code || food.id))
      .map((food) => [food.source_id || food.source_code || food.id, food])).values()];
  }

  private nutritionRequestCurrent(generation: number, name: string, token: string | null): boolean {
    return generation === this.nutritionGeneration && this.dialogOpen
      && this.form.name.trim() === name && this.inventory.getToken() === token;
  }

  private applySelectedNutrition(food: NutritionFood, outcomeId: string, token: string | null): void {
    if (food.catalog_only) throw new Error('Hồ sơ nguồn chưa thể liên kết. Bạn vẫn có thể lưu không liên kết.');
    this.form = { ...this.form, food_id: food.id, food_description: food.description };
    this.selectedNutrition = food;
    this.confirmedNutritionOutcomeId = outcomeId;
    this.nutritionSelectionToken = token;
    this.nutritionLinkMode = 'selected';
    this.nutritionResults = [];
  }

  async searchNutrition(): Promise<void> {
    const name = this.form.name.trim();
    if (this.searchingNutrition || this.saving) return;
    if (name.length < 2) {
      this.nutritionError = 'Nhập ít nhất 2 ký tự để tra cứu dữ liệu dinh dưỡng.';
      return;
    }
    this.form = { ...this.form, food_id: null, food_description: null };
    this.resetNutrition();
    const generation = this.nutritionGeneration;
    const token = this.inventory.getToken();
    this.nutritionLookupToken = token;
    this.nutritionLookupName = name;
    this.searchingNutrition = true;
    try {
      const result = await this.inventory.resolveNutrition({ query: name, food_state: this.nutritionFoodState.trim() || undefined, allow_external: false });
      if (!this.nutritionRequestCurrent(generation, name, token)) return;
      this.nutritionOutcomeId = result.outcomeId;
      this.setNutritionCandidates(result);
      const candidate = this.nutritionResults[0];
      if (result.status === 'auto_match' && this.nutritionResults.length === 1 && !this.nutritionNeedsReview(candidate)) {
        const selected = await this.inventory.confirmNutrition(result.outcomeId, candidate.id);
        if (!this.nutritionRequestCurrent(generation, name, token)) return;
        this.applySelectedNutrition(selected, result.outcomeId, token);
      } else if (!this.nutritionResults.length && !this.nutritionCatalogResults.length) {
        this.nutritionError = result.status === 'needs_confirmation'
          ? 'Chưa đủ dữ liệu để chọn hồ sơ. Bạn vẫn có thể lưu kho không liên kết dinh dưỡng.'
          : 'Chưa tìm thấy thực phẩm phù hợp. Bạn vẫn có thể lưu kho không liên kết dinh dưỡng.';
      }
    } catch (error) {
      if (this.nutritionRequestCurrent(generation, name, token)) this.nutritionError = this.errorMessage(error);
    } finally {
      if (generation === this.nutritionGeneration) this.searchingNutrition = false;
      this.changeDetector.markForCheck();
    }
  }

  async selectNutrition(food: NutritionFood): Promise<void> {
    if (food.catalog_only || this.searchingNutrition || this.saving || !this.nutritionOutcomeId
      || !this.nutritionResults.some((candidate) => candidate.id === food.id)) return;
    if (!this.dialogOpen || this.nutritionLookupToken !== this.inventory.getToken() || this.nutritionLookupName !== this.form.name.trim()) {
      this.nutritionError = 'Thông tin tra cứu đã thay đổi. Vui lòng tra cứu lại.';
      return;
    }
    const generation = ++this.nutritionGeneration;
    const token = this.inventory.getToken();
    const name = this.form.name.trim();
    const outcomeId = this.nutritionOutcomeId;
    this.searchingNutrition = true;
    this.nutritionError = '';
    try {
      const selected = await this.inventory.confirmNutrition(outcomeId, food.id);
      if (!this.nutritionRequestCurrent(generation, name, token)) return;
      this.applySelectedNutrition(selected, outcomeId, token);
    } catch (error) {
      if (this.nutritionRequestCurrent(generation, name, token)) this.nutritionError = this.errorMessage(error);
    } finally {
      if (generation === this.nutritionGeneration) this.searchingNutrition = false;
      this.changeDetector.markForCheck();
    }
  }

  async lookupBarcode(): Promise<void> {
    const barcode = this.barcodeManual.trim();
    if (!/^\d{8,14}$/.test(barcode)) {
      this.barcodeMessage = 'Mã vạch phải gồm 8-14 chữ số.';
      return;
    }
    await this.resolveBarcode(barcode);
  }

  async toggleBarcodeScan(): Promise<void> {
    if (this.scanningBarcode) {
      this.stopBarcodeScan('Đã dừng quét mã vạch.');
      return;
    }
    await this.startBarcodeScan();
  }

  private async startBarcodeScan(): Promise<void> {
    const Detector = (window as Window & { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      this.barcodeMessage = 'Trình duyệt chưa hỗ trợ quét mã vạch bằng camera. Bạn có thể nhập mã tay.';
      return;
    }
    try {
      this.barcodeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      this.scanningBarcode = true;
      this.barcodeMessage = 'Đang mở camera... đưa mã vạch vào khung hình.';
      this.changeDetector.markForCheck();
      await new Promise((r) => setTimeout(r, 0));
      const video = document.getElementById('barcodeVideo') as HTMLVideoElement | null;
      if (!video) throw new Error('Không tìm thấy khung camera.');
      video.srcObject = this.barcodeStream;
      await video.play();
      const detector = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'] });
      const scan = async () => {
        if (!this.scanningBarcode) return;
        try {
          const barcodes = await detector.detect(video);
          const value = barcodes?.[0]?.rawValue?.trim();
          if (value && /^\d{8,14}$/.test(value)) {
            this.barcodeManual = value;
            this.stopBarcodeScan(`Đã nhận mã: ${value}. Đang tra cứu...`);
            await this.resolveBarcode(value);
            return;
          }
        } catch {
          // keep scanning; some frames fail while camera warms up
        }
        this.barcodeScanTimer = window.setTimeout(scan, 350);
      };
      this.barcodeScanTimer = window.setTimeout(scan, 400);
    } catch (error) {
      this.stopBarcodeScan(error instanceof Error ? error.message : 'Không thể mở camera. Hãy nhập mã vạch thủ công.');
    }
  }

  private stopBarcodeScan(message?: string): void {
    this.scanningBarcode = false;
    if (this.barcodeScanTimer !== null) {
      window.clearTimeout(this.barcodeScanTimer);
      this.barcodeScanTimer = null;
    }
    if (this.barcodeStream) {
      for (const track of this.barcodeStream.getTracks()) track.stop();
      this.barcodeStream = null;
    }
    const video = document.getElementById('barcodeVideo') as HTMLVideoElement | null;
    if (video) video.srcObject = null;
    if (message) this.barcodeMessage = message;
    this.changeDetector.markForCheck();
  }

  private async resolveBarcode(barcode: string): Promise<void> {
    if (this.saving || !this.dialogOpen) return;
    this.form = { ...this.form, food_id: null, food_description: null };
    this.resetNutrition();
    const generation = this.nutritionGeneration;
    const token = this.inventory.getToken();
    const name = this.form.name.trim();
    this.nutritionLookupToken = token;
    this.nutritionLookupName = name;
    this.searchingNutrition = true;
    this.nutritionError = '';
    this.nutritionResults = [];
    try {
      const result = await this.inventory.resolveNutrition({ barcode, query: this.form.name.trim() || undefined, allow_external: false });
      if (!this.nutritionRequestCurrent(generation, name, token)) return;
      this.nutritionOutcomeId = result.outcomeId;
      this.setNutritionCandidates(result);
      if (result.status === 'auto_match' && this.nutritionResults.length === 1 && !this.nutritionNeedsReview(this.nutritionResults[0])) {
        const selected = await this.inventory.confirmNutrition(result.outcomeId, this.nutritionResults[0].id);
        if (!this.nutritionRequestCurrent(generation, name, token)) return;
        this.applySelectedNutrition(selected, result.outcomeId, token);
        this.barcodeMessage = `Đã đối chiếu mã vạch với: ${selected.description}. Vui lòng xác nhận trước khi lưu.`;
      } else if (this.nutritionResults.length) {
        this.barcodeMessage = 'Mã vạch khớp nhiều hồ sơ. Hãy chọn một hồ sơ bên dưới để xác nhận.';
      } else {
        this.nutritionResults = [];
        this.barcodeMessage = 'Mã chưa có trong catalog local, hãy tra cứu theo tên';
      }
    } catch (error) {
      if (this.nutritionRequestCurrent(generation, name, token)) this.nutritionError = this.errorMessage(error);
    } finally {
      if (generation === this.nutritionGeneration) this.searchingNutrition = false;
      this.changeDetector.markForCheck();
    }
  }

  private applySpeechTranscript(transcript: string): void {
    const parsed = this.parseSpeechInventory(transcript);
    if (parsed.quantity !== null) {
      this.form = {
        ...this.form,
        name: parsed.name,
        quantity: parsed.quantity,
        unit: parsed.unit ?? this.form.unit,
      };
      this.clearFieldError('name');
      this.clearFieldError('quantity');
      this.clearFieldError('unit');
      const unitLabel = parsed.unit ?? this.form.unit;
      this.speechMessage = `Đã nghe: "${transcript}". Đã điền ${parsed.quantity} ${unitLabel} - ${parsed.name}. Bấm "Dừng" nếu xong, rồi kiểm tra trước khi lưu.`;
      return;
    }

    // No clear quantity detected: keep existing quantity/unit, only fill name.
    this.form = { ...this.form, name: parsed.name };
    this.clearFieldError('name');
    this.speechMessage = `Đã nghe: "${transcript}". Đã điền tên. Chưa nhận rõ số lượng/đơn vị nên bạn vui lòng kiểm tra hoặc sửa tay trước khi lưu.`;
  }

  private parseSpeechInventory(transcript: string): { name: string; quantity: string | null; unit: string | null } {
    const cleaned = this.normalizeSpeechText(transcript);
    if (!cleaned) return { name: '', quantity: null, unit: null };

    const tokens = cleaned.split(' ').filter(Boolean);
    const fromStart = this.parseLeadingQuantity(tokens);
    if (fromStart) return fromStart;
    const fromEnd = this.parseTrailingQuantity(tokens);
    if (fromEnd) return fromEnd;

    // fallback: find one clear quantity token anywhere, but only if it's unambiguous
    const matches: Array<{ index: number; nextIndex: number; quantity: string; unit: string | null }> = [];
    for (let i = 0; i < tokens.length; i++) {
      const quantity = this.parseSpokenNumber(tokens, i);
      if (!quantity) continue;
      let nextIndex = quantity.nextIndex;
      let unit: string | null = null;
      const maybeUnit = this.normalizeSpeechUnit(tokens[nextIndex] ?? '');
      if (maybeUnit) { unit = maybeUnit; nextIndex += 1; }
      matches.push({ index: i, nextIndex, quantity: quantity.value, unit });
      i = nextIndex - 1;
    }
    if (matches.length === 1) {
      const m = matches[0];
      const name = [...tokens.slice(0, m.index), ...tokens.slice(m.nextIndex)].join(' ').trim().slice(0, 120);
      if (name) return { name, quantity: m.quantity, unit: m.unit };
    }

    return { name: cleaned.slice(0, 120), quantity: null, unit: null };
  }

  private normalizeSpeechText(transcript: string): string {
    return transcript
      .toLowerCase()
      .replace(/[.,:;!?()"]/g, ' ')
      .replace(/\b(số lượng|so luong|số lượng|sl)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private parseLeadingQuantity(tokens: string[]): { name: string; quantity: string; unit: string | null } | null {
    const quantity = this.parseSpokenNumber(tokens, 0);
    if (!quantity) return null;
    let index = quantity.nextIndex;
    let unit: string | null = null;
    if (index < tokens.length) {
      const normalizedUnit = this.normalizeSpeechUnit(tokens[index]);
      if (normalizedUnit) {
        unit = normalizedUnit;
        index += 1;
      }
    }
    const name = tokens.slice(index).join(' ').trim().slice(0, 120);
    if (!name || name.length < 1) return null;
    return { name, quantity: quantity.value, unit };
  }

  private parseTrailingQuantity(tokens: string[]): { name: string; quantity: string; unit: string | null } | null {
    // Find a numeric token from the right (supports "trứng gà 2 quả" / "thịt bò 500 g")
    for (let i = tokens.length - 1; i >= 1; i--) {
      const quantity = this.parseSpokenNumber(tokens, i);
      if (!quantity) continue;
      // Only accept if number is at end or followed only by a unit token
      let unit: string | null = null;
      let endIndex = quantity.nextIndex;
      if (endIndex < tokens.length) {
        const normalizedUnit = this.normalizeSpeechUnit(tokens[endIndex]);
        if (normalizedUnit && endIndex === tokens.length - 1) {
          unit = normalizedUnit;
          endIndex += 1;
        } else {
          continue; // number appears in middle of name; ambiguous
        }
      }
      if (endIndex !== tokens.length) continue;
      const name = tokens.slice(0, i).join(' ').trim().slice(0, 120);
      if (!name) continue;
      // Avoid cases where the whole thing is just number/unit
      return { name, quantity: quantity.value, unit };
    }
    return null;
  }

  private parseSpokenNumber(tokens: string[], index: number): { value: string; nextIndex: number } | null {
    const raw = (tokens[index] ?? '').toLowerCase().trim();
    if (!raw) return null;

    const direct = this.normalizeNumericToken(raw);
    if (direct) {
      // support "1 phẩy 5" / "1 rưỡi"
      const next = (tokens[index + 1] ?? '').toLowerCase().trim();
      const next2 = (tokens[index + 2] ?? '').toLowerCase().trim();
      if ((next === 'phẩy' || next === 'phay' || next === 'chấm' || next === 'cham') && /^\d$/.test(next2)) {
        return { value: `${direct},${next2}`, nextIndex: index + 3 };
      }
      if (next === 'rưỡi' || next === 'ruoi') {
        const base = Number(direct.replace(',', '.'));
        if (Number.isFinite(base)) return { value: String(base + 0.5).replace('.', ','), nextIndex: index + 2 };
      }
      return { value: direct, nextIndex: index + 1 };
    }

    const numberWords: Record<string, number> = {
      'không': 0, 'khong': 0, 'một': 1, 'mot': 1, 'mốt': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'bon': 4, 'tư': 4, 'tu': 4,
      'năm': 5, 'nam': 5, 'lăm': 5, 'lam': 5, 'sáu': 6, 'sau': 6, 'bảy': 7, 'bay': 7, 'tám': 8, 'tam': 8, 'chín': 9, 'chin': 9,
      'mười': 10, 'muoi': 10, 'chục': 10, 'chuc': 10, 'nửa': 0.5, 'nua': 0.5
    };

    const w1 = numberWords[raw];
    if (w1 === undefined) return null;
    if (w1 === 0.5) return { value: '0,5', nextIndex: index + 1 };

    let value = w1;
    let next = index + 1;
    if (w1 === 10) {
      const w2 = numberWords[(tokens[next] ?? '').toLowerCase().trim()];
      if (w2 !== undefined && w2 >= 0 && w2 < 10) { value = 10 + w2; next += 1; }
    } else if (w1 > 0) {
      const w2raw = (tokens[next] ?? '').toLowerCase().trim();
      const w2 = numberWords[w2raw];
      if (w2raw === 'mươi' || w2raw === 'muoi') {
        value = w1 * 10;
        next += 1;
        const w3 = numberWords[(tokens[next] ?? '').toLowerCase().trim()];
        if (w3 !== undefined && w3 >= 0 && w3 < 10) { value += w3; next += 1; }
      } else if (w2 === 10) {
        value = w1 * 10;
        next += 1;
      }
    }

    const sep = (tokens[next] ?? '').toLowerCase().trim();
    const decimalWord = numberWords[(tokens[next + 1] ?? '').toLowerCase().trim()];
    if ((sep === 'phẩy' || sep === 'phay' || sep === 'chấm' || sep === 'cham') && decimalWord !== undefined && decimalWord >= 0 && decimalWord < 10) {
      return { value: `${value},${decimalWord}`, nextIndex: next + 2 };
    }
    if (sep === 'rưỡi' || sep === 'ruoi') {
      return { value: String(value + 0.5).replace('.', ','), nextIndex: next + 1 };
    }

    if (!Number.isFinite(value) || value < 0 || value > 99999999) return null;
    return { value: String(value), nextIndex: next };
  }

  private normalizeNumericToken(raw: string): string | null {
    const cleaned = raw.replace(/[.,]+$/g, '');
    const match = cleaned.match(/^(\d+(?:[\.,]\d{1,2})?)$/);
    if (!match) return null;
    const value = Number(match[1].replace(',', '.'));
    if (!Number.isFinite(value) || value < 0 || value > 99999999) return null;
    return match[1].replace('.', ',');
  }

  private normalizeSpeechUnit(raw: string): string | null {
    const token = raw.toLowerCase().normalize('NFC').trim().replace(/[.,!?:;]$/g, '');
    const map: Record<string, string> = {
      'g': 'g', 'gram': 'g', 'gam': 'g',
      'kg': 'kg', 'ký': 'kg', 'ky': 'kg', 'kilo': 'kg', 'kilogram': 'kg',
      'ml': 'ml', 'mililit': 'ml', 'milliliter': 'ml',
      'l': 'lít', 'lít': 'lít', 'lit': 'lít',
      'quả': 'quả', 'qua': 'quả', 'trái': 'quả', 'trai': 'quả', 'cái': 'quả', 'cai': 'quả', 'con': 'quả',
      'hộp': 'hộp', 'hop': 'hộp',
      'gói': 'gói', 'goi': 'gói',
      'chai': 'chai',
      'bó': 'bó', 'bo': 'bó',
      'củ': 'củ', 'cu': 'củ',
      'lon': 'lon',
      'túi': 'túi', 'tui': 'túi',
      'món': 'món', 'mon': 'món'
    };
    return map[token] ?? null;
  }

  private mergeSavedItem(saved: InventoryItem): InventoryItem[] {
    const exists = this.items.some((item) => item.id === saved.id);
    if (exists) return this.items.map((item) => item.id === saved.id ? saved : item);
    return [saved, ...this.items];
  }

  private focusFoodName(): void {
    requestAnimationFrame(() => this.foodNameInput?.nativeElement.focus());
  }

  private speechRecognitionCtor(): SpeechRecognitionCtor | null {
    const scope = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
  }

  private clearFormErrors(): void {
    this.fieldErrors = {};
    this.formError = '';
  }

  private blankForm(): FoodForm {
    return { name: '', quantity: '1', unit: 'món', expiry_date: '', food_id: null, food_description: null };
  }

  private quantityErrorFor(quantityText: string, quantity: number): string | null {
    if (!quantityText) return 'Nhập số lượng.';
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(quantityText)) {
      return 'Nhập số không âm, tối đa 2 chữ số thập phân.';
    }
    if (!Number.isFinite(quantity) || quantity > 99999999) {
      return 'Số lượng không được vượt quá 99.999.999.';
    }
    return null;
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string' && error.trim()) return error;
    return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  }
}
