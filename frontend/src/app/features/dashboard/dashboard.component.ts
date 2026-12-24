import { DecimalPipe } from '@angular/common';
import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { InventoryItem, InventoryService, Meal, MealSlot, MealSuggestion, SavedMealPlan, SavedMealPlanDetail, UnverifiedItem } from '../../core/services/inventory.service';
import { expiryDays, ExpiryFilter } from '../../core/services/inventory-expiry';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  @Input({ required: true }) items: InventoryItem[] = [];
  @Input() calorieTarget: number | null = null;
  @Input() showProfileReminder = false;
  @Output() inventoryRequested = new EventEmitter<{ event: MouseEvent; filter: ExpiryFilter }>();
  @Output() profileRequested = new EventEmitter<void>();
  @Output() reminderDeferred = new EventEmitter<void>();
  generatingSuggestion = false;
  suggestion = '';
  suggestionError = '';
  suggestionSummary = '';
  private suggestionKcal: number | null = null;
  mealSuggestions: Meal[] = [];
  unverifiedItems: UnverifiedItem[] = [];
  savingPlan = false;
  planSaveMessage = '';
  planSaveError = '';
  savedPlans: SavedMealPlan[] = [];
  loadingPlanDetail = false;
  planDetail: SavedMealPlanDetail | null = null;
  planDetailError = '';
  selectedMealSlot: '' | MealSlot = '';
  suggestionSlot = '';

  constructor(
    private readonly inventory: InventoryService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    void this.loadSavedPlans();
  }

  get urgentCount(): number {
    return this.urgentItems.length;
  }

  get availableCount(): number {
    return this.items.filter((item) => item.quantity > 0
      && (item.expiry_date === null || (expiryDays(item.expiry_date) ?? -1) >= 0)).length;
  }

  get urgentItems(): InventoryItem[] {
    return this.items.filter((item) => {
      const days = expiryDays(item.expiry_date);
      return item.quantity > 0 && days !== null && days >= 0 && days <= 3;
    }).sort((left, right) => left.expiry_date!.localeCompare(right.expiry_date!));
  }

  get expiredCount(): number {
    return this.items.filter((item) => {
      const days = expiryDays(item.expiry_date);
      return item.quantity > 0 && days !== null && days < 0;
    }).length;
  }

  expiryLabel(item: InventoryItem): string {
    const days = expiryDays(item.expiry_date);
    return days === 0 ? 'Hạn hôm nay' : `Còn ${days} ngày`;
  }

  get unverifiedNames(): string {
    return this.unverifiedItems.map((item) => item.name).join(', ');
  }

  get canSaveSuggestion(): boolean {
    return this.mealSuggestions.length > 0 && this.unverifiedItems.length === 0
      && this.suggestionKcal !== null && Number.isFinite(this.suggestionKcal) && this.suggestionKcal >= 0;
  }

  openInventory(filter: ExpiryFilter = 'all'): void {
    this.inventoryRequested.emit({ event: new MouseEvent('click'), filter });
  }

  todayLabel(): string {
    return new Date().toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  planDateLabel(value: string): string {
    const [year, month, day] = value.split('-');
    return year && month && day ? `${day}/${month}/${year}` : value;
  }

  mealSlotLabel(value?: string | null): string {
    switch (value) {
      case 'breakfast': return 'Bữa sáng';
      case 'lunch': return 'Bữa trưa';
      case 'dinner': return 'Bữa tối';
      case 'snack': return 'Bữa phụ';
      default: return 'Bữa';
    }
  }

  mealSlotPhrase(value?: string | null): string {
    switch (value) {
      case 'breakfast': return 'bữa sáng';
      case 'lunch': return 'bữa trưa';
      case 'dinner': return 'bữa tối';
      default: return 'bữa phụ';
    }
  }

  selectMealSlot(slot: MealSlot): void {
    this.selectedMealSlot = slot;
  }

  saveButtonLabel(): string {
    return `Lưu ${this.mealSlotPhrase(this.suggestionSlot || this.selectedMealSlot)} này`;
  }

  suggestionHeading(): string {
    return `${this.mealSlotLabel(this.suggestionSlot || this.selectedMealSlot || '')} gồm ${this.mealSuggestions.length} món`;
  }

  planDetailHeading(): string {
    if (!this.planDetail) return '';
    const slot = this.planDetail.meals[0]?.meal_slot;
    return `Thực đơn ${this.mealSlotPhrase(slot)} ngày ${this.planDateLabel(this.planDetail.plan_date)}`;
  }

  private buildSuggestionSummary(result: MealSuggestion): string {
    const slotLabel = this.mealSlotLabel(result.mealSlot || this.selectedMealSlot || '');
    const targetText = result.targetKcal.toLocaleString('vi-VN');
    const budgetText = result.budgetKcal !== null ? `~${result.budgetKcal.toLocaleString('vi-VN')}` : '~nhiều kcal';
    const budgetCompare = result.budgetKcal !== null
      ? `ngân sách bữa ${result.budgetKcal.toLocaleString('vi-VN')} kcal`
      : 'ngân sách bữa';
    const head = `${slotLabel} — hướng tới ${budgetText} kcal (từ mục tiêu ${targetText} kcal/ngày).`;
    if (result.confidence === 'estimated') {
      return `${head} Ước tính ${result.totalKcal?.toLocaleString('vi-VN')} kcal, chênh ${result.differenceKcal?.toLocaleString('vi-VN')} kcal so với ${budgetCompare}. Khẩu phần nằm trong lượng thực phẩm hiện có.`;
    }
    if (result.knownKcal === null) {
      return `${head} Chưa có phần kcal nào đủ căn cứ. Cần bổ sung dữ liệu cho: ${result.unverifiedItems.map((item) => item.name).join(', ')}. Chưa thể so sánh với mục tiêu năng lượng.`;
    }
    return `${head} Đã tính được ${result.knownKcal.toLocaleString('vi-VN')} kcal từ nguyên liệu có dữ liệu; còn thiếu: ${result.unverifiedItems.map((item) => item.name).join(', ')}. Không đối chiếu gợi ý này với mục tiêu kcal.`;
  }

  async generateSuggestion(): Promise<void> {
    if (this.generatingSuggestion) return;
    if (!this.selectedMealSlot) return;
    this.generatingSuggestion = true;
    this.suggestion = '';
    this.suggestionError = '';
    this.suggestionSummary = '';
    this.suggestionKcal = null;
    this.mealSuggestions = [];
    this.unverifiedItems = [];
    this.planSaveMessage = '';
    this.planSaveError = '';
    this.changeDetector.markForCheck();
    try {
      const result = await this.inventory.suggestMeals(this.selectedMealSlot);
      this.suggestionSlot = result.mealSlot || this.selectedMealSlot;
      this.suggestion = result.suggestion;
      this.mealSuggestions = result.meals;
      this.suggestionKcal = result.confidence === 'estimated' ? result.totalKcal : null;
      this.unverifiedItems = result.unverifiedItems;
      this.suggestionSummary = this.buildSuggestionSummary(result);
    } catch (error) {
      this.suggestionError = error instanceof Error ? error.message : 'Chưa thể tạo gợi ý.';
    } finally {
      this.generatingSuggestion = false;
      this.changeDetector.markForCheck();
    }
  }

  async saveSuggestion(): Promise<void> {
    if (this.savingPlan || !this.canSaveSuggestion) return;
    this.savingPlan = true;
    this.planSaveMessage = '';
    this.planSaveError = '';
    this.changeDetector.markForCheck();
    try {
      const saved = await this.inventory.saveMealPlan(this.todayIsoDate(), this.mealSuggestions);
      const savedPlan: SavedMealPlan = {
        ...saved,
        meal_slots: [...new Set(this.mealSuggestions.map((meal) => meal.mealSlot))],
      };
      this.savedPlans = [savedPlan, ...this.savedPlans.filter((plan) => plan.id !== savedPlan.id)];
      this.planSaveMessage = `Đã lưu ${this.mealSlotPhrase(this.suggestionSlot || this.selectedMealSlot)}. Kho thực phẩm không tự bị trừ.`;
    } catch (error) {
      this.planSaveError = error instanceof Error ? error.message : 'Chưa thể lưu thực đơn.';
    } finally {
      this.savingPlan = false;
      this.changeDetector.markForCheck();
    }
  }

  async openPlanDetail(id: string): Promise<void> {
    if (this.loadingPlanDetail) return;
    this.loadingPlanDetail = true;
    this.planDetail = null;
    this.planDetailError = '';
    this.changeDetector.markForCheck();
    try {
      this.planDetail = await this.inventory.readMealPlan(id);
    } catch (error) {
      this.planDetailError = error instanceof Error ? error.message : 'Chưa thể mở thực đơn.';
    } finally {
      this.loadingPlanDetail = false;
      this.changeDetector.markForCheck();
    }
  }

  closePlanDetail(): void {
    this.planDetail = null;
    this.planDetailError = '';
  }

  private async loadSavedPlans(): Promise<void> {
    try {
      this.savedPlans = await this.inventory.listMealPlans();
      this.changeDetector.markForCheck();
    } catch {
      // The suggestion flow remains available when the saved-plan list cannot load.
    }
  }

  private todayIsoDate(): string {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${today.getFullYear()}-${month}-${day}`;
  }
}
