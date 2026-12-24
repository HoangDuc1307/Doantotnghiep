import { Injectable } from '@angular/core';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner';

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  expiry_date: string | null;
  food_id: string | null;
  food_description?: string | null;
  food_link_status?: 'auto_match' | 'confirmed' | 'needs_confirmation' | 'unlinked';
  nutrition_link_status?: 'auto' | 'selected' | 'needs_confirmation' | 'none' | 'unusable';
  food_source_id?: string | null;
  food_source_version?: string | null;
  food_source_url?: string | null;
  food_source_locator?: string | null;
  food_base_quantity?: number | string | null;
  food_base_unit?: string | null;
  food_quality_flags?: string | string[] | null;
  food_state?: string | null;
  food_source?: string | null;
  food_validation_status?: string | null;
  food_requires_inventory_confirmation?: boolean | null;
  food_energy_kcal_per_100g?: number | null;
  food_energy_unit_unresolved?: boolean;
  created_at: string;
  pendingSync?: boolean;
}

export type NutritionLinkMode = 'auto' | 'selected' | 'none';

export interface InventoryInput {
  name: string;
  quantity: number;
  unit: string;
  expiry_date: string | null;
  food_id: string | null;
  nutrition_link_mode?: NutritionLinkMode;
  nutrition_outcome_id?: string;
}

export interface NutritionFood {
  catalog_only?: boolean;
  id: string;
  description: string;
  energy_kcal_per_100g: number | null;
  energy_unit_unresolved?: boolean;
  quality_flags?: string | string[] | null;
  source_id?: string | null;
  source_code?: string | null;
  source_version?: string | null;
  source_url?: string | null;
  source_locator?: string | null;
  base_quantity?: number | string | null;
  base_unit?: string | null;
  food_state?: string | null;
  brand?: string | null;
  barcode?: string | null;
  source?: string | null;
  validation_status?: string | null;
  requires_inventory_confirmation?: boolean;
}

export interface NutritionResolveResult {
  outcomeId: string;
  status: 'auto_match' | 'needs_confirmation' | 'no_match';
  candidates: NutritionFood[];
  catalogCandidates?: NutritionFood[];
  externalCandidates: unknown[];
  externalLookupStatus?: 'not_requested' | 'matched' | 'no_match' | 'unavailable';
  rationale: { reason?: string; [key: string]: unknown };
}

export interface Account {
  id: string;
  name: string;
  email: string;
  height_cm: number | null;
  weight_kg: number | null;
  daily_calorie_target: number | null;
  age_years: number | null;
  sex_for_equation: 'male' | 'female' | null;
  activity_factor: number | null;
  target_method: 'manual' | 'estimated';
}

export interface ProfileInput {
  height_cm: number | null;
  weight_kg: number | null;
  daily_calorie_target: number;
  age_years?: number | null;
  sex_for_equation?: 'male' | 'female' | null;
  activity_factor?: number | null;
  target_method?: 'manual' | 'estimated';
}

export interface CalorieEstimateInput {
  height_cm: number | null;
  weight_kg: number | null;
  age_years: number | null;
  sex_for_equation: 'male' | 'female' | null;
  activity_factor: number | null;
}

export interface CalorieEstimate {
  bmr: number;
  tdee: number;
  suggested_daily_calorie_target: number;
  formula: string;
  note: string;
}

export interface MealSuggestion {
  suggestion: string;
  model: string;
  totalKcal: number | null;
  knownKcal: number | null;
  targetKcal: number;
  differenceKcal: number | null;
  confidence: 'estimated' | 'partial';
  unverifiedItems: UnverifiedItem[];
  meals: Meal[];
  mealSlot: string;
  budgetKcal: number | null;
}

export interface UnverifiedItem { id: string; name: string; }

export interface MealIngredient {
  inventoryId: string;
  name: string;
  quantity: number;
  unit: string;
  kcal: number | null;
}

export interface Meal {
  name: string;
  mealSlot: string;
  ingredients: MealIngredient[];
  steps: string[];
}

export interface SavedMealPlan {
  id: string;
  plan_date: string;
  target_kcal: number;
  total_kcal: number;
  status: 'confirmed';
  meal_names: string[];
  meal_slots: string[];
}

export interface SavedMealPlanDetail {
  id: string;
  plan_date: string;
  target_kcal: number;
  total_kcal: number;
  status: 'confirmed';
  meals: SavedMealPlanMeal[];
}

export interface SavedMealPlanMeal {
  line_no: number;
  meal_slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  servings: number;
  energy_snapshot: number;
  name: string;
  instructions: string | null;
  ingredients: SavedMealPlanIngredient[];
}

export interface SavedMealPlanIngredient {
  line_no: number;
  quantity: number;
  unit: string;
  food_name: string;
}

interface AuthResponse { user: Account; token: string; }
interface ApiError { message?: string; }
export type PendingOp =
  | { id: string; type: 'create'; tempId: string; payload: InventoryInput; created_at: string; uncertain?: boolean }
  | { id: string; type: 'update'; itemId: string; payload: InventoryInput; uncertain?: boolean }
  | { id: string; type: 'delete'; itemId: string; uncertain?: boolean };

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly apiUrl = (window as Window & { __API_URL__?: string }).__API_URL__
    ?? `${window.location.protocol}//${window.location.hostname}:4000/api`;
  private readonly tokenKey = 'pantry_auth_token';
  private readonly scopeKey = 'pantry_user_scope';
  private readonly cachePrefix = 'pantry_inventory_cache_v1';
  private readonly queuePrefix = 'pantry_inventory_queue_v1';
  private userScope = 'anonymous';

  getToken(): string | null { return localStorage.getItem(this.tokenKey); }
  private assertInventorySession(scope = this.userScope, token = this.getToken()): void {
    let valid = false;
    try {
      const parts = token?.split('.') ?? [];
      const base64 = (parts[0] ?? '').replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
      valid = parts.length === 2 && !!parts[1] && payload.sub === scope
        && typeof payload.exp === 'number' && payload.exp > Date.now();
    } catch { /* Malformed local session must not expose another account's queue. */ }
    if (!valid || scope === 'anonymous' || scope !== this.userScope
      || scope !== localStorage.getItem(this.scopeKey) || token !== this.getToken()) {
      throw new Error('Phiên đăng nhập đã thay đổi.');
    }
  }
  restoreUserScopeFromToken(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const parts = token.split('.');
      if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
      const payloadPart = parts[0];
      const storedScope = localStorage.getItem(this.scopeKey);
      if (!storedScope) return false;
      const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const payload = JSON.parse(atob(padded)) as { sub?: unknown; exp?: unknown };
      const userId = typeof payload.sub === 'string' ? payload.sub : '';
      const exp = typeof payload.exp === 'number' ? payload.exp : 0;
      if (!userId || exp <= Date.now() || userId !== storedScope) {
        this.setUserScope(null);
        return false;
      }
      this.setUserScope(userId);
      return true;
    } catch {
      this.setUserScope(null);
      return false;
    }
  }
  setUserScope(userId: string | null | undefined): void {
    this.userScope = userId && userId.trim() ? userId : 'anonymous';
    if (this.userScope === 'anonymous') localStorage.removeItem(this.scopeKey);
    else localStorage.setItem(this.scopeKey, this.userScope);
  }
  private get cacheKey(): string { return `${this.cachePrefix}:${this.userScope}`; }
  private get queueKey(): string { return `${this.queuePrefix}:${this.userScope}`; }
  private readJson<T>(key: string, fallback: T): T {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  }
  private collectKeys(prefix: string): string[] {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) keys.push(key);
    }
    return keys;
  }
  async register(name: string, email: string, password: string): Promise<Account> {
    return this.authenticate('/auth/register', { name, email, password });
  }
  async login(email: string, password: string): Promise<Account> {
    return this.authenticate('/auth/login', { email, password });
  }
  me(): Promise<Account> { return this.request('/auth/me'); }
  estimateProfile(input: CalorieEstimateInput): Promise<CalorieEstimate> {
    return this.request('/auth/profile/estimate', { method: 'POST', body: JSON.stringify(input) });
  }
  updateProfile(profile: ProfileInput): Promise<Account> {
    return this.request('/auth/profile', { method: 'PATCH', body: JSON.stringify(profile) });
  }
  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.scopeKey);
    // Prevent cross-account data leak on shared device.
    for (const key of this.collectKeys(`${this.cachePrefix}:`)) {
      const scope = key.slice(this.cachePrefix.length + 1);
      if (!this.readJson<PendingOp[]>(`${this.queuePrefix}:${scope}`, []).length) localStorage.removeItem(key);
    }
    this.userScope = 'anonymous';
  }
  async list(): Promise<InventoryItem[]> {
    const scope = this.userScope;
    const token = this.getToken();
    this.assertInventorySession(scope, token);
    try {
      const items = await this.request<InventoryItem[]>('/inventory');
      this.assertInventorySession(scope, token);
      if (this.hasPendingChanges()) return this.markPending(this.readCache());
      this.writeCache(items);
      return this.markPending(items);
    } catch (error) {
      this.assertInventorySession(scope, token);
      if (!this.isNetworkError(error)) throw error;
      const cached = this.readCache();
      if (cached) return this.markPending(cached);
      throw error;
    }
  }
  resolveNutrition(input: { query?: string; barcode?: string; food_state?: string; allow_external?: boolean }): Promise<NutritionResolveResult> {
    return this.request('/nutrition/resolve', { method: 'POST', body: JSON.stringify(input) });
  }
  confirmNutrition(outcomeId: string, foodId: string): Promise<NutritionFood> {
    return this.request('/nutrition/confirm', { method: 'POST', body: JSON.stringify({ outcome_id: outcomeId, food_id: foodId }) });
  }
  async create(item: InventoryInput): Promise<InventoryItem> {
    return this.withInventoryLock(() => this.createLocked(item));
  }
  private async createLocked(item: InventoryInput): Promise<InventoryItem> {
    if (this.queue.some((op) => op.type === 'create' && op.uncertain)) {
      throw new Error('Hãy đối chiếu lần thêm thực phẩm chưa xác định trước khi lưu tiếp.');
    }
    const offline = !navigator.onLine || this.hasPendingChanges();
    const scope = this.userScope;
    const token = this.getToken();
    const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const opId = crypto.randomUUID?.() ?? tempId;
    const createdAt = new Date().toISOString();
    if (!offline) this.enqueue({ id: opId, type: 'create', tempId, payload: item, created_at: createdAt, uncertain: true });
    try {
      if (offline) throw new TypeError('Offline');
      const created = await this.request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(item) });
      this.assertInventorySession(scope, token);
      this.writeCache([created, ...this.readCache().filter((entry) => entry.id !== created.id && entry.id !== tempId)]);
      this.queue = this.queue.filter((entry) => entry.id !== opId);
      return created;
    } catch (error) {
      if (!this.isNetworkError(error)) throw error;
      if (!offline) throw new Error('Chưa xác định thực phẩm đã được lưu hay chưa. Vui lòng kiểm tra kho trước khi thử lại.');
      const localItem: InventoryItem = { id: tempId, ...item, created_at: createdAt, pendingSync: true };
      this.enqueue({ id: crypto.randomUUID?.() ?? tempId, type: 'create', tempId, payload: item, created_at: localItem.created_at });
      this.writeCache(this.readCache());
      return localItem;
    }
  }
  async update(id: string, item: InventoryInput): Promise<InventoryItem> {
    return this.withInventoryLock(() => this.updateLocked(id, item));
  }
  private async updateLocked(id: string, item: InventoryInput): Promise<InventoryItem> {
    this.assertItemNotUncertain(id);
    const online = navigator.onLine && !this.hasPendingChanges();
    if (id.startsWith('tmp_')) this.requireQueuedCreate(id);
    const scope = this.userScope;
    const token = this.getToken();
    const opId = crypto.randomUUID?.() ?? `${id}-${Date.now()}`;
    if (online) this.enqueue({ id: opId, type: 'update', itemId: id, payload: item, uncertain: true });
    try {
      if (!online) throw new TypeError('Offline');
      const updated = await this.request<InventoryItem>(`/inventory/${id}`, { method: 'PATCH', body: JSON.stringify(item) });
      this.assertInventorySession(scope, token);
      this.writeCache(this.readCache().map((entry) => entry.id === id ? { ...updated } : entry));
      this.queue = this.queue.filter((entry) => entry.id !== opId);
      return updated;
    } catch (error) {
      if (!this.isNetworkError(error)) throw error;
      if (online) throw new Error('Chưa xác định thực phẩm đã được cập nhật hay chưa. Vui lòng kiểm tra kho.');
      if (id.startsWith('tmp_')) {
        this.replaceQueuedCreate(id, item);
      } else {
        this.enqueue({ id: crypto.randomUUID?.() ?? `${id}-${Date.now()}`, type: 'update', itemId: id, payload: item });
      }
      const local: InventoryItem = { id, ...item, created_at: this.readCache().find((e) => e.id === id)?.created_at ?? new Date().toISOString(), pendingSync: true };
      this.writeCache(this.readCache().map((entry) => entry.id === id ? local : entry));
      return local;
    }
  }
  async remove(id: string): Promise<void> {
    return this.withInventoryLock(() => this.removeLocked(id));
  }
  private async removeLocked(id: string): Promise<void> {
    this.assertItemNotUncertain(id);
    const online = navigator.onLine && !this.hasPendingChanges();
    if (id.startsWith('tmp_')) this.requireQueuedCreate(id);
    const scope = this.userScope;
    const token = this.getToken();
    const opId = crypto.randomUUID?.() ?? `${id}-${Date.now()}`;
    if (online) this.enqueue({ id: opId, type: 'delete', itemId: id, uncertain: true });
    try {
      if (!online) throw new TypeError('Offline');
      await this.request<void>(`/inventory/${id}`, { method: 'DELETE' });
      this.assertInventorySession(scope, token);
      this.writeCache(this.readCache().filter((entry) => entry.id !== id));
      this.queue = this.queue.filter((entry) => entry.id !== opId);
    } catch (error) {
      if (!this.isNetworkError(error)) throw error;
      if (online) throw new Error('Chưa xác định thực phẩm đã được xóa hay chưa. Vui lòng kiểm tra kho.');
      if (id.startsWith('tmp_')) {
        this.writeCache(this.readCache().filter((entry) => entry.id !== id));
        this.removeQueueForTemp(id);
      } else {
        this.enqueue({ id: crypto.randomUUID?.() ?? `${id}-${Date.now()}`, type: 'delete', itemId: id });
      }
      this.writeCache(this.readCache().filter((entry) => entry.id !== id));
      this.saveQueue();
    }
  }
  suggestMeals(mealSlot: MealSlot): Promise<MealSuggestion> {
    return this.request('/meal-plans/suggestions', { method: 'POST', body: JSON.stringify({ meal_slot: mealSlot }) });
  }
  listMealPlans(): Promise<SavedMealPlan[]> { return this.request('/meal-plans'); }
  readMealPlan(id: string): Promise<SavedMealPlanDetail> { return this.request(`/meal-plans/${id}`); }
  saveMealPlan(planDate: string, meals: Meal[]): Promise<SavedMealPlan> {
    return this.request('/meal-plans', { method: 'POST', body: JSON.stringify({ plan_date: planDate, meals }) });
  }

  hasPendingChanges(): boolean { return this.queue.length > 0; }

  private async withInventoryLock<T>(operation: () => Promise<T>): Promise<T> {
    if (!navigator.locks) throw new Error('Trình duyệt không hỗ trợ đồng bộ an toàn.');
    const scope = this.userScope;
    const token = this.getToken();
    return navigator.locks.request('pantry-inventory', () => {
      this.assertInventorySession(scope, token);
      return operation();
    });
  }

  getUncertainChanges(): PendingOp[] {
    if (this.userScope !== localStorage.getItem(this.scopeKey)) return [];
    return this.queue.filter((op) => op.uncertain);
  }

  async listServerInventory(): Promise<InventoryItem[]> {
    const scope = this.userScope;
    const token = this.getToken();
    const items = await this.request<InventoryItem[]>('/inventory');
    this.assertInventorySession(scope, token);
    return items;
  }

  async resolveUncertain(id: string, action: 'applied' | 'retry', serverItemId?: string): Promise<void> {
    if (!navigator.locks) throw new Error('Trình duyệt không hỗ trợ đồng bộ an toàn.');
    const scope = this.userScope;
    const token = this.getToken();
    await navigator.locks.request('pantry-inventory', async () => {
      this.assertInventorySession(scope, token);
      const op = this.queue.find((entry) => entry.id === id);
      if (!op || !op.uncertain) throw new Error('Thay đổi không còn cần đối chiếu.');
      if (action === 'retry') {
        this.queue = this.queue.map((entry) => entry.id === id ? { ...entry, uncertain: false } : entry);
        const result = await this.syncPendingLocked();
        if (result.failed || this.getUncertainChanges().some((entry) => entry.id === id)) throw new Error('Chưa xác định thay đổi đã được lưu hay chưa. Vui lòng đối chiếu lại.');
        return;
      }
      if (op.type !== 'create') {
        const items = await this.listServerInventory();
        this.assertInventorySession(scope, token);
        this.writeCache(items);
        this.queue = this.queue.filter((entry) => entry.id !== id);
        return;
      }
      const items = await this.listServerInventory();
      if (!serverItemId || !items.some((item) => item.id === serverItemId)) throw new Error('Hãy chọn thực phẩm trong kho máy chủ.');
      this.assertInventorySession(scope, token);
      this.writeCache(items);
      this.queue = this.queue.filter((entry) => entry.id !== id).map((entry) =>
        entry.type !== 'create' && entry.itemId === op.tempId ? { ...entry, itemId: serverItemId } : entry);
    });
  }

  async syncPending(): Promise<{ synced: number; remaining: number; failed: number }> {
    return this.withInventoryLock(() => this.syncPendingLocked());
  }
  private async syncPendingLocked(): Promise<{ synced: number; remaining: number; failed: number }> {
    if (!navigator.onLine || this.queue.length === 0) return { synced: 0, remaining: this.queue.length, failed: 0 };
    let synced = 0;
    let failed = 0;
    const scope = this.userScope;
    const token = this.getToken();
    while (this.queue.length > 0) {
      if (this.userScope !== scope || this.getToken() !== token || localStorage.getItem(this.scopeKey) !== scope) break;
      const op = this.queue[0];
      try {
        if (op.uncertain) { failed += 1; break; }
        this.queue = this.queue.map((entry) => entry.id === op.id ? { ...entry, uncertain: true } : entry);
        if (op.type === 'create') {
          const created = await this.request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(op.payload) });
          if (this.userScope !== scope || this.getToken() !== token || localStorage.getItem(this.scopeKey) !== scope) break;
          this.writeCache(this.readCache().map((item) => item.id === op.tempId ? { ...created } : item));
          this.queue = this.queue.filter((entry) => entry.id !== op.id).map((entry) => {
            if (entry.type === 'update' && entry.itemId === op.tempId) return { ...entry, itemId: created.id };
            if (entry.type === 'delete' && entry.itemId === op.tempId) return { ...entry, itemId: created.id };
            return entry;
          });
          synced += 1;
        } else if (op.type === 'update') {
          const updated = await this.request<InventoryItem>(`/inventory/${op.itemId}`, { method: 'PATCH', body: JSON.stringify(op.payload) });
          if (this.userScope !== scope || this.getToken() !== token || localStorage.getItem(this.scopeKey) !== scope) break;
          this.writeCache(this.readCache().map((item) => item.id === op.itemId ? { ...updated } : item));
          this.queue = this.queue.filter((entry) => entry.id !== op.id);
          synced += 1;
        } else {
          await this.request<void>(`/inventory/${op.itemId}`, { method: 'DELETE' });
          if (this.userScope !== scope || this.getToken() !== token || localStorage.getItem(this.scopeKey) !== scope) break;
          this.writeCache(this.readCache().filter((item) => item.id !== op.itemId));
          this.queue = this.queue.filter((entry) => entry.id !== op.id);
          synced += 1;
        }
        this.saveQueue();
      } catch (error) {
        if (this.isNetworkError(error)) break;
        // M2 safety: do NOT drop rejected op silently (risk of data loss). Keep it for manual review.
        failed += 1;
        console.warn('[inventory.sync] skipped rejected op', { opId: op.id, type: op.type, reason: error instanceof Error ? error.message : String(error) });
        break;
      }
    }
    return { synced, remaining: this.queue.length, failed };
  }

  private get queue(): PendingOp[] {
    const scoped = this.readJson<PendingOp[] | null>(this.queueKey, null);
    if (Array.isArray(scoped)) return scoped;
    // shortcut: legacy data has no owner; add explicit recovery before importing it.
    return [];
  }
  private set queue(value: PendingOp[]) { localStorage.setItem(this.queueKey, JSON.stringify(value)); }
  private saveQueue(): void { localStorage.setItem(this.queueKey, JSON.stringify(this.queue)); }
  private enqueue(op: PendingOp): void { this.queue = [...this.queue, op]; }
  private assertItemNotUncertain(id: string): void {
    if (this.queue.some((op) => op.uncertain && (op.type === 'create' ? op.tempId === id : op.itemId === id))) {
      throw new Error('Hãy đối chiếu thay đổi chưa xác định của thực phẩm trước khi sửa hoặc xóa.');
    }
  }
  private requireQueuedCreate(tempId: string): void {
    const op = this.queue.find((entry) => entry.type === 'create' && entry.tempId === tempId);
    if (!op || op.uncertain) throw new Error('Hãy đối chiếu thực phẩm chưa xác định trước khi sửa hoặc xóa.');
  }
  private replaceQueuedCreate(tempId: string, payload: InventoryInput): void {
    this.queue = this.queue.map((op) => op.type === 'create' && op.tempId === tempId ? { ...op, payload } : op);
    this.saveQueue();
  }
  private removeQueueForTemp(tempId: string): void {
    this.queue = this.queue.filter((op) => !(op.type === 'create' && op.tempId === tempId));
  }
  private readCache(): InventoryItem[] {
    const scoped = this.readJson<InventoryItem[] | null>(this.cacheKey, null);
    let items = Array.isArray(scoped) ? scoped : [];
    // Queue is the recovery source if a crash or quota error interrupts a cache write.
    for (const op of this.queue) {
      if (op.type === 'create') {
        const local = { id: op.tempId, ...op.payload, created_at: op.created_at, pendingSync: true };
        items = [local, ...items.filter((item) => item.id !== op.tempId)];
      } else if (op.type === 'update') {
        const existing = items.find((item) => item.id === op.itemId);
        const local = { ...existing, id: op.itemId, ...op.payload, created_at: existing?.created_at ?? '', pendingSync: true };
        items = [local, ...items.filter((item) => item.id !== op.itemId)];
      } else {
        items = items.filter((item) => item.id !== op.itemId);
      }
    }
    return items;
  }
  private writeCache(items: InventoryItem[]): void {
    localStorage.setItem(this.cacheKey, JSON.stringify(items));
  }
  private markPending(items: InventoryItem[]): InventoryItem[] {
    const pendingIds = new Set<string>();
    for (const op of this.queue) {
      if (op.type === 'create') pendingIds.add(op.tempId);
      if (op.type === 'update' || op.type === 'delete') pendingIds.add(op.itemId);
    }
    return items.map((item) => pendingIds.has(item.id) ? { ...item, pendingSync: true } : item);
  }
  isNetworkError(error: unknown): boolean {
    return error instanceof TypeError || (error instanceof Error && /Không kết nối được máy chủ|Failed to fetch|NetworkError/i.test(error.message));
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    if (path === '/inventory' || path.startsWith('/inventory/')) this.assertInventorySession(this.userScope, token);
    let response: Response;
    try {
      response = await fetch(`${this.apiUrl}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      });
    } catch {
      throw new TypeError('Không kết nối được máy chủ. Kiểm tra backend và kết nối mạng.');
    }
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as ApiError;
      throw new Error(payload.message || 'Yêu cầu chưa thực hiện được.');
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  private async authenticate(path: string, body: Record<string, string>): Promise<Account> {
    const result = await this.request<AuthResponse>(path, { method: 'POST', body: JSON.stringify(body) });
    localStorage.setItem(this.tokenKey, result.token);
    return result.user;
  }
}
