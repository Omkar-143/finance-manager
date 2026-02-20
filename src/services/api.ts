import { Transaction, Budget, Debt, SavingsGoal, CustomCategory, AIAnalysisResult, MagicParseResult, RecurringTransaction, PaginatedResponse } from '@/types';

const API_BASE = '/api';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${url}`, options);
    if (!res.ok) {
        let message = res.statusText;
        try {
            const body = await res.json();
            if (body?.error) message = body.error;
        } catch { /* ignore parse error */ }
        throw new Error(message);
    }
    return res.json();
}

export const api = {
    swrFetcher: (url: string) => fetchJson<any>(url),
    transactions: {
        getAll: (page = 1, limit = 50) => fetchJson<PaginatedResponse<Transaction>>(`/transactions?page=${page}&limit=${limit}`),
        create: (data: Partial<Transaction>) => fetchJson<Transaction>('/transactions', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
        bulkCreate: (data: Partial<Transaction>[]) => fetchJson<{ message: string, count: number }>('/transactions/bulk', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
        update: (id: string, data: Partial<Transaction>) => fetchJson<Transaction>(`/transactions?id=${id}`, { // Assuming query param or dynamic route
            method: 'PUT',
            body: JSON.stringify(data),
        }),
        delete: (id: string) => fetchJson<void>(`/transactions?id=${id}`, {
            method: 'DELETE',
        }),
    },
    recurring: {
        getAll: () => fetchJson<RecurringTransaction[]>('/recurring'),
        create: (data: Partial<RecurringTransaction>) => fetchJson<RecurringTransaction>('/recurring', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
        update: (id: string, data: Partial<RecurringTransaction>) => fetchJson<RecurringTransaction>(`/recurring?id=${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
        delete: (id: string) => fetchJson<void>(`/recurring?id=${id}`, {
            method: 'DELETE',
        }),
        process: () => fetchJson<{ message: string, processedCount: number }>('/recurring/process', {
            method: 'POST'
        }),
    },
    budgets: {
        getAll: () => fetchJson<Budget[]>('/budgets'),
        upsert: (data: Budget) => fetchJson<Budget>('/budgets', { // Upsert logic usually
            method: 'POST',
            body: JSON.stringify(data),
        }),
    },
    goals: {
        getAll: () => fetchJson<SavingsGoal[]>('/goals'),
        create: (data: Partial<SavingsGoal>) => fetchJson<SavingsGoal>('/goals', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
        update: (id: string, data: Partial<SavingsGoal>) => fetchJson<SavingsGoal>(`/goals?id=${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
        delete: (id: string) => fetchJson<void>(`/goals?id=${id}`, {
            method: 'DELETE',
        }),
    },
    debts: {
        getAll: () => fetchJson<Debt[]>('/debts'),
        create: (data: Partial<Debt>) => fetchJson<Debt>('/debts', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
        update: (id: string, data: Partial<Debt>) => fetchJson<Debt>(`/debts?id=${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),
        delete: (id: string) => fetchJson<void>(`/debts?id=${id}`, {
            method: 'DELETE',
        }),
    },
    categories: {
        getAll: () => fetchJson<CustomCategory[]>('/categories'),
        create: (data: CustomCategory) => fetchJson<CustomCategory>('/categories', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
        delete: (id: string) => fetchJson<void>(`/categories?id=${id}`, {
            method: 'DELETE',
        }),
    },
    ai: {
        analyze: (transactions: Transaction[]) => fetchJson<AIAnalysisResult>('/ai/analyze', {
            method: 'POST',
            body: JSON.stringify({ transactions }),
        }),
        magic: (text: string, image?: string) => fetchJson<MagicParseResult>('/ai/magic', {
            method: 'POST',
            body: JSON.stringify({ text, image }),
        }),
        mapFile: (headers: string[], sampleData: Record<string, unknown>[]) => fetchJson<Record<string, string | null>>('/ai/map-file', {
            method: 'POST',
            body: JSON.stringify({ headers, sampleData }),
        }),
    },
    system: {
        wipe: () => fetchJson<{ message: string }>('/wipe', { method: 'POST' }),
        restore: (data: unknown) => fetchJson<{ message: string }>('/restore', {
            method: 'POST',
            body: JSON.stringify(data)
        }),
    }
};
