import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Account, InventoryItem, InventoryService } from './core/services/inventory.service';
import { AuthComponent, AuthenticationResult } from './features/auth/auth.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { InventoryComponent } from './features/inventory/inventory.component';
import { ProfileComponent } from './features/profile/profile.component';

type AppPath = '/' | '/inventory';
type FeedbackTone = 'error' | 'success';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AuthComponent, DashboardComponent, InventoryComponent, ProfileComponent],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  currentPath: AppPath = this.pathFor(window.location.pathname);
  authenticated = false;
  account: Account | null = null;
  items: InventoryItem[] = [];
  inventoryLoading = false;
  feedbackMessage = '';
  feedbackTone: FeedbackTone = 'error';
  profileDialogOpen = false;
  syncingInventory = false;

  private profileOpener: HTMLElement | null = null;
  private readonly onUnhandledRejection = (event: PromiseRejectionEvent): void => this.showError(event.reason);
  private readonly onWindowError = (event: ErrorEvent): void => this.showError(event.message || 'Đã xảy ra lỗi trong giao diện.');
  private readonly onPopState = (): void => {
    this.currentPath = this.pathFor(window.location.pathname);
    this.scrollToPath('smooth');
    this.changeDetector.markForCheck();
  };

  constructor(
    private readonly inventory: InventoryService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    window.addEventListener('unhandledrejection', this.onUnhandledRejection);
    window.addEventListener('error', this.onWindowError);
    window.addEventListener('popstate', this.onPopState);
    if (window.location.pathname !== this.currentPath) window.history.replaceState({}, '', this.currentPath);
    if (this.inventory.getToken()) void this.restoreSession();
  }

  ngOnDestroy(): void {
    window.removeEventListener('unhandledrejection', this.onUnhandledRejection);
    window.removeEventListener('error', this.onWindowError);
    window.removeEventListener('popstate', this.onPopState);
  }

  @HostListener('window:online')
  async onOnline(): Promise<void> {
    if (!this.authenticated) return;
    await this.syncInventoryChanges(true);
  }

  navigate(event: MouseEvent, path: AppPath): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
    this.currentPath = path;
    this.scrollToPath('smooth');
  }

  get showProfileReminder(): boolean {
    return this.account !== null && this.account.daily_calorie_target === null && !this.profileDialogOpen
      && Date.now() >= Number(localStorage.getItem(this.profileReminderKey()) || 0);
  }

  completeAuthentication(result: AuthenticationResult): void {
    this.account = result.account;
    this.inventory.setUserScope(result.account.id);
    this.authenticated = true;
    this.profileOpener = null;
    this.profileDialogOpen = result.isNewAccount && result.account.daily_calorie_target === null;
    this.changeDetector.markForCheck();
    void this.loadInventory();
    this.scrollToPath('auto');
  }

  logout(): void {
    this.inventory.logout();
    this.authenticated = false;
    this.account = null;
    this.items = [];
    this.feedbackMessage = '';
    this.profileDialogOpen = false;
    this.profileOpener = null;
  }

  handleAuthFeedback(message: string): void {
    this.feedbackTone = 'error';
    this.feedbackMessage = message;
  }

  handleInventoryFeedback(feedback: { message: string; tone: FeedbackTone }): void {
    this.feedbackTone = feedback.tone;
    this.feedbackMessage = feedback.message;
  }

  openProfile(): void {
    this.profileOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.profileDialogOpen = true;
  }

  deferProfileReminder(): void {
    if (this.account) localStorage.setItem(this.profileReminderKey(), String(Date.now() + 86400000));
    this.changeDetector.markForCheck();
  }

  completeProfile(account: Account): void {
    this.account = account;
    this.profileDialogOpen = false;
    localStorage.removeItem(this.profileReminderKey());
    this.restoreProfileFocus();
    this.changeDetector.markForCheck();
  }

  closeProfile(): void {
    this.profileDialogOpen = false;
    if (this.account?.daily_calorie_target === null) this.deferProfileReminder();
    this.restoreProfileFocus();
  }

  private restoreProfileFocus(): void {
    const opener = this.profileOpener;
    this.profileOpener = null;
    requestAnimationFrame(() => {
      const fallback = document.querySelector<HTMLElement>('#home .menu-link');
      const target = opener?.isConnected ? opener : fallback?.isConnected ? fallback : null;
      target?.focus({ preventScroll: true });
    });
  }

  private async restoreSession(): Promise<void> {
    try {
      this.account = await this.inventory.me();
      this.inventory.setUserScope(this.account.id);
      this.authenticated = true;
      await this.syncInventoryChanges(false);
      await this.loadInventory();
      this.changeDetector.markForCheck();
      this.scrollToPath('auto');
    } catch (error) {
      // Mất mạng khi reload: giữ phiên và hiển thị kho đã cache, không xóa token.
      if (this.inventory.isNetworkError(error)) {
        // Mất mạng khi reload: giữ phiên nhưng không đọc cache chưa xác định chủ sở hữu.
        this.inventory.setUserScope(null);
        this.authenticated = true;
        this.items = [];
        this.showError('Mất kết nối. Vui lòng thử lại khi có mạng để tải kho an toàn.');
        this.changeDetector.markForCheck();
        return;
      }
      this.inventory.logout();
      this.authenticated = false;
      this.showError(error);
    }
  }

  private async loadInventory(): Promise<void> {
    this.inventoryLoading = true;
    this.changeDetector.markForCheck();
    try {
      this.items = await this.inventory.list();
    } catch (error) {
      this.showError(error);
    } finally {
      this.inventoryLoading = false;
      this.changeDetector.markForCheck();
    }
  }

  private async syncInventoryChanges(notify: boolean): Promise<void> {
    if (this.syncingInventory || !this.inventory.hasPendingChanges()) return;
    this.syncingInventory = true;
    try {
      const result = await this.inventory.syncPending();
      if (result.synced > 0) {
        this.items = await this.inventory.list();
      }
      if (notify && result.synced > 0) {
        this.feedbackTone = 'success';
        this.feedbackMessage = result.failed > 0
          ? `Đã đồng bộ ${result.synced} thay đổi. ${result.failed} thay đổi bị từ chối, cần kiểm tra lại.`
          : `Đã đồng bộ ${result.synced} thay đổi kho khi có mạng trở lại.`;
      } else if (notify && result.failed > 0) {
        this.feedbackTone = 'error';
        this.feedbackMessage = `${result.failed} thay đổi kho chưa đồng bộ được do bị máy chủ từ chối. Vui lòng kiểm tra lại dữ liệu.`;
      }
    } catch (error) {
      if (notify) this.showError(error);
    } finally {
      this.syncingInventory = false;
      this.changeDetector.markForCheck();
    }
  }

  private pathFor(pathname: string): AppPath {
    return pathname.replace(/\/$/, '') === '/inventory' ? '/inventory' : '/';
  }

  private profileReminderKey(): string {
    return `pantry_profile_reminder_until_${this.account?.id ?? ''}`;
  }

  private scrollToPath(behavior: ScrollBehavior): void {
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior }));
  }

  private showError(error: unknown): void {
    this.feedbackTone = 'error';
    this.feedbackMessage = error instanceof Error ? error.message : typeof error === 'string' && error.trim() ? error : 'Đã có lỗi xảy ra. Vui lòng thử lại.';
    this.changeDetector.markForCheck();
  }
}
