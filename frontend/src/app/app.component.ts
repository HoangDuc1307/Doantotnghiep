import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ExpiryFilter } from './core/services/inventory-expiry';
import { Account, InventoryItem, InventoryService, PendingOp } from './core/services/inventory.service';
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
  @ViewChild(InventoryComponent) inventoryComponent?: InventoryComponent;
  currentPath: AppPath = this.pathFor(window.location.pathname);
  authenticated = false;
  account: Account | null = null;
  items: InventoryItem[] = [];
  inventoryLoading = false;
  feedbackMessage = '';
  feedbackTone: FeedbackTone = 'error';
  profileDialogOpen = false;
  syncingInventory = false;
  reconciliationItems: InventoryItem[] = [];
  reconciliationSelection: Record<string, string> = {};
  reconciliationLoading = false;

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
    if (!this.account) {
      await this.restoreSession();
      return;
    }
    await this.syncInventoryChanges(true);
  }

  @HostListener('window:storage', ['$event'])
  onStorage(event: StorageEvent): void {
    if (event.key !== null && event.key !== 'pantry_auth_token' && event.key !== 'pantry_user_scope') return;
    // Another tab owns the new session; only clear this tab's private view.
    this.authenticated = false;
    this.account = null;
    this.items = [];
    this.reconciliationItems = [];
    this.reconciliationSelection = {};
    this.profileDialogOpen = false;
    this.profileOpener = null;
    this.showError('Phiên đăng nhập đã thay đổi ở tab khác. Vui lòng tải lại trang.');
  }

  navigate(event: MouseEvent, path: AppPath): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
    this.currentPath = path;
    this.scrollToPath('smooth');
  }

  openInventory(request: { event: MouseEvent; filter: ExpiryFilter }): void {
    this.inventoryComponent?.applyExpiryFilter(request.filter);
    this.navigate(request.event, '/inventory');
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
    void this.syncInventoryChanges(true).then(() => this.loadInventory());
    this.scrollToPath('auto');
  }

  logout(): void {
    const pending = this.inventory.hasPendingChanges();
    this.inventory.logout();
    this.authenticated = false;
    this.account = null;
    this.items = [];
    this.feedbackTone = 'error';
    this.feedbackMessage = pending ? 'Thay đổi chưa đồng bộ còn lưu trên thiết bị này. Đăng nhập lại tài khoản để kiểm tra; lưu ý khi dùng máy chung.' : '';
    this.reconciliationItems = [];
    this.reconciliationSelection = {};
    this.profileDialogOpen = false;
    this.profileOpener = null;
  }

  get uncertainChanges(): PendingOp[] { return this.inventory.getUncertainChanges(); }

  async loadServerItems(): Promise<void> {
    const accountId = this.account?.id;
    const token = this.inventory.getToken();
    this.reconciliationItems = [];
    this.reconciliationSelection = {};
    this.reconciliationLoading = true;
    try {
      const items = await this.inventory.listServerInventory();
      if (this.account?.id === accountId && this.authenticated && this.inventory.getToken() === token) this.reconciliationItems = items;
    } catch (error) { if (this.inventory.getToken() === token) this.showError(error); }
    finally { this.reconciliationLoading = false; this.changeDetector.markForCheck(); }
  }

  async reconcile(change: PendingOp, action: 'applied' | 'retry'): Promise<void> {
    if (this.reconciliationLoading) return;
    const accountId = this.account?.id;
    const token = this.inventory.getToken();
    const selected = this.reconciliationSelection[change.id];
    if (action === 'applied' && change.type === 'create' && !selected) {
      this.showError('Hãy tải kho máy chủ và chọn đúng thực phẩm đã được lưu.');
      return;
    }
    const message = action === 'retry'
      ? 'Bạn đã kiểm tra kho máy chủ và chắc chắn muốn thử lại? Thao tác có thể bị lặp nếu đã được lưu.'
      : 'Bạn xác nhận thay đổi này đã được áp dụng trên máy chủ?';
    if (!window.confirm(message)) return;
    this.reconciliationLoading = true;
    try {
      await this.inventory.resolveUncertain(change.id, action, selected);
      if (this.authenticated && this.account?.id === accountId && this.inventory.getToken() === token) {
        await this.syncInventoryChanges(true);
        if (this.authenticated && this.account?.id === accountId && this.inventory.getToken() === token) await this.loadInventory();
      }
    } catch (error) { if (this.account?.id === accountId && this.inventory.getToken() === token) this.showError(error); }
    finally { this.reconciliationLoading = false; this.changeDetector.markForCheck(); }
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
    const token = this.inventory.getToken();
    try {
      const account = await this.inventory.me();
      if (token !== this.inventory.getToken()) return;
      this.account = account;
      this.inventory.setUserScope(this.account.id);
      this.authenticated = true;
      await this.syncInventoryChanges(false);
      await this.loadInventory();
      this.changeDetector.markForCheck();
      this.scrollToPath('auto');
    } catch (error) {
      if (token !== this.inventory.getToken()) return;
      // Mất mạng khi reload: giữ phiên và hiển thị kho đã cache, không xóa token.
      if (this.inventory.isNetworkError(error)) {
        const recoveredScope = this.inventory.restoreUserScopeFromToken();
        this.authenticated = recoveredScope;
        if (recoveredScope) await this.loadInventory();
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
    const token = this.inventory.getToken();
    const accountId = this.account?.id;
    this.inventoryLoading = true;
    this.changeDetector.markForCheck();
    try {
      const items = await this.inventory.list();
      if (this.authenticated && this.account?.id === accountId && this.inventory.getToken() === token) this.items = items;
    } catch (error) {
      if (this.inventory.getToken() === token) this.showError(error);
    } finally {
      this.inventoryLoading = false;
      this.changeDetector.markForCheck();
    }
  }

  private async syncInventoryChanges(notify: boolean): Promise<void> {
    if (this.syncingInventory || !this.inventory.hasPendingChanges()) return;
    const token = this.inventory.getToken();
    const accountId = this.account?.id;
    this.syncingInventory = true;
    try {
      const result = await this.inventory.syncPending();
      if (!this.authenticated || this.account?.id !== accountId || this.inventory.getToken() !== token) return;
      if (result.synced > 0) {
        await this.loadInventory();
      }
      if (notify && result.synced > 0) {
        this.feedbackTone = 'success';
        this.feedbackMessage = result.failed > 0
          ? `Đã đồng bộ ${result.synced} thay đổi. ${result.failed} thay đổi cần kiểm tra lại.`
          : `Đã đồng bộ ${result.synced} thay đổi kho khi có mạng trở lại.`;
      } else if (notify && result.failed > 0) {
        this.feedbackTone = 'error';
        this.feedbackMessage = `${result.failed} thay đổi kho chưa đồng bộ được. Vui lòng kiểm tra lại dữ liệu.`;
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
