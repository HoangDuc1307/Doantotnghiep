import { ChangeDetectorRef, Component, EventEmitter, Output } from '@angular/core';
import { Account, InventoryService } from '../../core/services/inventory.service';

export interface AuthenticationResult {
  account: Account;
  isNewAccount: boolean;
}

@Component({
  selector: 'app-auth',
  standalone: true,
  templateUrl: './auth.component.html',
})
export class AuthComponent {
  @Output() authenticated = new EventEmitter<AuthenticationResult>();
  @Output() feedback = new EventEmitter<string>();

  authMode: 'login' | 'signup' = 'login';
  showPassword = false;
  busy = false;
  fieldErrors: { name?: string; email?: string; password?: string } = {};
  formError = '';

  constructor(
    private readonly inventory: InventoryService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {}

  async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy) return;
    this.feedback.emit('');
    this.fieldErrors = {};
    this.formError = '';
    const formElement = event.currentTarget as HTMLFormElement;
    const form = new FormData(formElement);
    const name = String(form.get('name') ?? '').trim();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');
    if (this.authMode === 'signup' && (!name || name.length > 80)) this.fieldErrors.name = 'Nhập họ tên từ 1 đến 80 ký tự.';
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) this.fieldErrors.email = 'Nhập địa chỉ email hợp lệ.';
    if (password.length < 8 || password.length > 128) this.fieldErrors.password = 'Nhập mật khẩu từ 8 đến 128 ký tự.';
    const firstInvalid = Object.keys(this.fieldErrors)[0];
    if (firstInvalid) {
      formElement.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    this.busy = true;
    try {
      const account = this.authMode === 'signup'
        ? await this.inventory.register(name, email, password)
        : await this.inventory.login(email, password);
      this.authenticated.emit({ account, isNewAccount: this.authMode === 'signup' });
    } catch (error) {
      this.formError = this.errorMessage(error);
    } finally {
      this.busy = false;
      this.changeDetector.markForCheck();
    }
  }

  toggleMode(): void {
    if (this.busy) return;
    this.feedback.emit('');
    this.formError = '';
    this.fieldErrors = {};
    this.authMode = this.authMode === 'login' ? 'signup' : 'login';
  }

  private errorMessage(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string' && error.trim()) return error;
    return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
  }
}
