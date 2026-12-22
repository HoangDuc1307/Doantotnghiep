import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Account, CalorieEstimate, InventoryService, ProfileInput } from '../../core/services/inventory.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnChanges, AfterViewInit {
  @Input({ required: true }) account: Account | null = null;
  @Input() canSkip = false;
  @Output() profileUpdated = new EventEmitter<Account>();
  @Output() dismissed = new EventEmitter<void>();

  @ViewChild('profileDialog', { static: true }) private profileDialog?: ElementRef<HTMLElement>;

  private static readonly ACTIVITY_FACTOR_OPTIONS = [1.2, 1.375, 1.55, 1.725, 1.9];

  heightCm = '';
  weightKg = '';
  ageYears = '';
  sexForEquation: 'male' | 'female' | '' = '';
  activityFactor = '';
  dailyCalorieTarget = '';
  formError = '';
  estimateError = '';
  estimate: CalorieEstimate | null = null;
  estimating = false;
  saving = false;

  constructor(
    private readonly inventory: InventoryService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnChanges(): void {
    this.heightCm = this.account?.height_cm == null ? '' : String(this.account.height_cm);
    this.weightKg = this.account?.weight_kg == null ? '' : String(this.account.weight_kg);
    this.ageYears = this.account?.age_years == null ? '' : String(this.account.age_years);
    this.sexForEquation = this.account?.sex_for_equation ?? '';
    this.activityFactor = this.selectableActivityFactor(this.account?.activity_factor ?? null);
    this.dailyCalorieTarget = this.account?.daily_calorie_target == null ? '' : String(this.account.daily_calorie_target);
    this.formError = '';
    this.estimateError = '';
    this.estimate = null;
  }

  ngAfterViewInit(): void {
    this.profileDialog?.nativeElement.focus();
  }

  onModalKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const modal = this.profileDialog?.nativeElement;
    if (!modal) return;
    const focusables = Array.from(modal.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]',
    )).filter((el) => el.getClientRects().length > 0);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    const activeIndex = active ? focusables.indexOf(active) : -1;

    if (event.shiftKey) {
      if (active === first || active === modal || activeIndex === -1) {
        event.preventDefault();
        last.focus();
      }
      return;
    }

    if (active === last) {
      event.preventDefault();
      first.focus();
      return;
    }

    // If focused control was disabled/removed, keep focus inside the modal.
    if (activeIndex === -1 && active !== modal) {
      event.preventDefault();
      first.focus();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.dismiss();
  }

  dismiss(): void {
    if (!this.saving && !this.estimating) this.dismissed.emit();
  }

  async calculateEstimate(): Promise<void> {
    this.estimateError = '';
    this.estimate = null;
    const payload = this.estimatePayload();
    if (!payload) {
      this.estimateError = 'Nhập đủ giới tính, tuổi (18-120), chiều cao, cân nặng và hệ số vận động hợp lệ để ước tính BMR/TDEE.';
      this.changeDetector.markForCheck();
      return;
    }
    this.estimating = true;
    try {
      this.estimate = await this.inventory.estimateProfile(payload);
    } catch (error) {
      this.estimateError = error instanceof Error ? error.message : 'Không thể ước tính mục tiêu năng lượng lúc này.';
    } finally {
      this.estimating = false;
      this.changeDetector.markForCheck();
    }
  }

  applyEstimate(): void {
    if (!this.estimate) return;
    this.dailyCalorieTarget = String(this.estimate.suggested_daily_calorie_target);
  }

  async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError = '';
    const dailyCalorieTarget = Number(this.dailyCalorieTarget.trim());
    const heightCm = this.optionalNumber(this.heightCm);
    const weightKg = this.optionalNumber(this.weightKg);
    const ageYears = this.optionalInteger(this.ageYears, 18, 120);
    const activityFactor = this.optionalNumber(this.activityFactor);

    if (!Number.isInteger(dailyCalorieTarget) || dailyCalorieTarget <= 0 || dailyCalorieTarget > 10000) {
      this.formError = 'Nhập mục tiêu năng lượng là số nguyên từ 1 đến 10.000 kcal.';
      return;
    }
    if (heightCm === undefined || weightKg === undefined || ageYears === undefined || activityFactor === undefined) {
      this.formError = 'Chiều cao, cân nặng, tuổi và hệ số vận động phải là số hợp lệ.';
      return;
    }

    this.saving = true;
    try {
      const profile: ProfileInput = {
        height_cm: heightCm, weight_kg: weightKg, daily_calorie_target: dailyCalorieTarget,
        age_years: ageYears, sex_for_equation: this.sexForEquation || null, activity_factor: activityFactor,
        target_method: this.estimate ? 'estimated' : 'manual',
      };
      this.profileUpdated.emit(await this.inventory.updateProfile(profile));
    } catch (error) {
      this.formError = error instanceof Error ? error.message : 'Không thể lưu hồ sơ lúc này.';
    } finally {
      this.saving = false;
      this.changeDetector.markForCheck();
    }
  }

  private estimatePayload() {
    const heightCm = this.optionalNumber(this.heightCm);
    const weightKg = this.optionalNumber(this.weightKg);
    const ageYears = this.optionalInteger(this.ageYears, 18, 120);
    const activityFactor = this.optionalNumber(this.activityFactor);
    if (!this.sexForEquation || heightCm == null || weightKg == null || ageYears == null || activityFactor == null
      || heightCm === undefined || weightKg === undefined || ageYears === undefined || activityFactor === undefined) {
      return null;
    }
    return {
      height_cm: heightCm,
      weight_kg: weightKg,
      age_years: ageYears,
      sex_for_equation: this.sexForEquation,
      activity_factor: activityFactor,
    };
  }

  // DB stores activity_factor as NUMERIC(4,2), so 1.725 -> 1.73 and 1.375 -> 1.38.
  // Map back to the canonical option so the select does not render empty on reopen.
  private selectableActivityFactor(value: number | null): string {
    if (value == null) return '';
    const option = ProfileComponent.ACTIVITY_FACTOR_OPTIONS.find((factor) => Math.abs(factor - value) < 0.01);
    return option === undefined ? String(value) : String(option);
  }

  private optionalNumber(value: string): number | null | undefined {
    if (!value.trim()) return null;
    const number = Number(value.replace(',', '.'));
    return Number.isFinite(number) && number > 0 ? number : undefined;
  }

  private optionalInteger(value: string, minimum: number, maximum: number): number | null | undefined {
    if (!value.trim()) return null;
    const number = Number(value);
    return Number.isInteger(number) && number >= minimum && number <= maximum ? number : undefined;
  }
}
