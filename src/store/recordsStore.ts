import { create } from 'zustand';
import { suspends } from './api'; // <-- используем только /suspends

type FetchArgs = {
  q: string;
  page?: number;
  page_size?: number;
  ordering?: string;
  fields?: string[]; // client, account, msisdn, phone
};

type RecordsState = {
  records: any[];
  total: number;
  loading: boolean;
  visibleColumns: string[];
  setVisibleColumns: (cols: string[]) => void;
  fetchActives: (args: FetchArgs) => Promise<void>; // имя оставил прежним, чтобы не менять остальной код
};

export const useRecordsStore = create<RecordsState>((set) => ({
  records: [],
  total: 0,
  loading: false,
  visibleColumns: [],
  setVisibleColumns: (cols) => set({ visibleColumns: cols }),

  async fetchActives({
    q,
    page = 1,
    page_size = 50,
    ordering = '-created_at',
    fields = ['client', 'account', 'msisdn', 'phone'],
  }) {
    set({ loading: true });
    try {
      const params: any = { q, page, page_size, ordering };
      if (fields?.length) params.fields = fields.join(',');

      // ---- ГРУЗИМ ТОЛЬКО /suspends ----
      const resp = await suspends.list(params);
      const results = (resp as any)?.results ?? resp ?? [];
      const count =
        (resp as any)?.count ??
        (Array.isArray(results) ? results.length : 0);

      set({ records: results, total: count, loading: false });
    } catch (e) {
      set({ loading: false });
      throw e;
    }
  },
}));
