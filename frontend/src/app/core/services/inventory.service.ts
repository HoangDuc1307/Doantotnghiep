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
  created_at: string;
  pendingSync?: boolean;
}

export interface InventoryInput {
  name: string;
  quantity: number;
  unit: string;
  expiry_date: string | null;
  food_id: string | null;
}

export interface NutritionFood {
  id: string;
  description: string;
  energy_kcal_per_100g: number;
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
  externalCandidates: unknown[];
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
type PendingOp =
  | { id: string; type: 'create'; tempId: string; payload: InventoryInput; created_at: string }
  | { id: string; type: 'update'; itemId: string; payload: InventoryInput }
  | { id: string; type: 'delete'; itemId: string };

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
    for (const key of this.collectKeys(`${this.cachePrefix}:`)) localStorage.removeItem(key);
    for (const key of this.collectKeys(`${this.queuePrefix}:`)) localStorage.removeItem(key);
    // Also clear legacy unscoped keys from older builds.
    localStorage.removeItem(this.cachePrefix);
    localStorage.removeItem(this.queuePrefix);
    this.userScope = 'anonymous';
  }
  async list(): Promise<InventoryItem[]> {
    try {
      const items = await this.request<InventoryItem[]>('/inventory');
      this.writeCache(items);
      return this.markPending(items);
    } catch (error) {
      const cached = this.readCache();
      if (cached) return this.markPending(cached);
      throw error;
    }
  }
  resolveNutrition(input: { query?: string; barcode?: string; allow_external?: boolean }): Promise<NutritionResolveResult> {
    return this.request('/nutrition/resolve', { method: 'POST', body: JSON.stringify(input) });
  }
  confirmNutrition(outcomeId: string, foodId: string): Promise<NutritionFood> {
    return this.request('/nutrition/confirm', { method: 'POST', body: JSON.stringify({ outcome_id: outcomeId, food_id: foodId }) });
  }
  async create(item: InventoryInput): Promise<InventoryItem> {
    try {
      const created = await this.request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(item) });
      this.writeCache([created, ...this.readCache().filter((entry) => entry.id !== created.id)]);
      return created;
    } catch (error) {
      if (!this.isNetworkError(error)) throw error;
      const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const localItem: InventoryItem = { id: tempId, ...item, created_at: new Date().toISOString(), pendingSync: true };
      this.enqueue({ id: crypto.randomUUID?.() ?? tempId, type: 'create', tempId, payload: item, created_at: localItem.created_at });
      this.writeCache([localItem, ...this.readCache()]);
      return localItem;
    }
  }
  async update(id: string, item: InventoryInput): Promise<InventoryItem> {
    try {
      const updated = await this.request<InventoryItem>(`/inventory/${id}`, { method: 'PATCH', body: JSON.stringify(item) });
      this.writeCache(this.readCache().map((entry) => entry.id === id ? { ...updated } : entry));
      return updated;
    } catch (error) {
      if (!this.isNetworkError(error)) throw error;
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
    try {
      await this.request<void>(`/inventory/${id}`, { method: 'DELETE' });
      this.writeCache(this.readCache().filter((entry) => entry.id !== id));
    } catch (error) {
      if (!this.isNetworkError(error)) throw error;
      if (id.startsWith('tmp_')) {
        this.removeQueueForTemp(id);
      } else {
        this.queue = this.queue.filter((op) => !(op.type === 'update' && op.itemId === id));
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

  async syncPending(): Promise<{ synced: number; remaining: number; failed: number }> {
    if (!navigator.onLine || this.queue.length === 0) return { synced: 0, remaining: this.queue.length, failed: 0 };
    let synced = 0;
    let failed = 0;
    const queue = [...this.queue];
    for (const op of queue) {
      try {
        if (op.type === 'create') {
          const created = await this.request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(op.payload) });
          this.queue = this.queue.filter((entry) => entry.id !== op.id).map((entry) => {
            if (entry.type === 'update' && entry.itemId === op.tempId) return { ...entry, itemId: created.id };
            if (entry.type === 'delete' && entry.itemId === op.tempId) return { ...entry, itemId: created.id };
            return entry;
          });
          this.writeCache(this.readCache().map((item) => item.id === op.tempId ? { ...created } : item));
          synced += 1;
        } else if (op.type === 'update') {
          const updated = await this.request<InventoryItem>(`/inventory/${op.itemId}`, { method: 'PATCH', body: JSON.stringify(op.payload) });
          this.queue = this.queue.filter((entry) => entry.id !== op.id);
          this.writeCache(this.readCache().map((item) => item.id === op.itemId ? { ...updated } : item));
          synced += 1;
        } else {
          await this.request<void>(`/inventory/${op.itemId}`, { method: 'DELETE' });
          this.queue = this.queue.filter((entry) => entry.id !== op.id);
          this.writeCache(this.readCache().filter((item) => item.id !== op.itemId));
          synced += 1;
        }
        this.saveQueue();
      } catch (error) {
        if (this.isNetworkError(error)) break;
        // M2 safety: do NOT drop rejected op silently (risk of data loss). Keep it for manual review.
        failed += 1;
        console.warn('[inventory.sync] skipped rejected op', { opId: op.id, type: op.type, reason: error instanceof Error ? error.message : String(error) });
      }
    }
    return { synced, remaining: this.queue.length, failed };
  }

  private get queue(): PendingOp[] {
    const scoped = this.readJson<PendingOp[] | null>(this.queueKey, null);
    if (Array.isArray(scoped)) return scoped;
    // One-time migration from legacy shared key (pre user-scope). Only for real user scope.
    if (this.userScope !== 'anonymous') {
      const legacy = this.readJson<PendingOp[] | null>(this.queuePrefix, null);
      if (Array.isArray(legacy) && legacy.length > 0) {
        localStorage.setItem(this.queueKey, JSON.stringify(legacy));
        localStorage.removeItem(this.queuePrefix);
        return legacy;
      }
    }
    return [];
  }
  private set queue(value: PendingOp[]) { localStorage.setItem(this.queueKey, JSON.stringify(value)); }
  private saveQueue(): void { localStorage.setItem(this.queueKey, JSON.stringify(this.queue)); }
  private enqueue(op: PendingOp): void { this.queue = [...this.queue, op]; }
  private replaceQueuedCreate(tempId: string, payload: InventoryInput): void {
    this.queue = this.queue.map((op) => op.type === 'create' && op.tempId === tempId ? { ...op, payload } : op);
    this.saveQueue();
  }
  private removeQueueForTemp(tempId: string): void {
    this.queue = this.queue.filter((op) => !(op.type === 'create' && op.tempId === tempId));
  }
  private readCache(): InventoryItem[] {
    const scoped = this.readJson<InventoryItem[] | null>(this.cacheKey, null);
    if (Array.isArray(scoped)) return scoped;
    if (this.userScope !== 'anonymous') {
      const legacy = this.readJson<InventoryItem[] | null>(this.cachePrefix, null);
      if (Array.isArray(legacy) && legacy.length > 0) {
        localStorage.setItem(this.cacheKey, JSON.stringify(legacy));
        localStorage.removeItem(this.cachePrefix);
        return legacy;
      }
    }
    return [];
  }
  private writeCache(items: InventoryItem[]): void {
    localStorage.setItem(this.cacheKey, JSON.stringify(items.slice(0, 200)));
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
    let response: Response;
    try {
      response = await fetch(`${this.apiUrl}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(this.getToken() ? { Authorization: `Bearer ${this.getToken()}` } : {}),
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
