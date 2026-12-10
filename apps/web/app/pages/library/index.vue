<script setup lang="ts">
import type { StudentDirectoryItem } from '~/types/academic';
import type {
  BookLoanItem,
  LibraryBookItem,
  ReadingLogItem,
} from '~/types/library';
import { extractApiErrorMessage } from '~/types/auth';

useHead({ title: 'Perpustakaan Sekolah' });

const { user } = useAuth();
const route = useRoute();
const roles = computed(() => user.value?.roles ?? []);
const canManage = computed(() =>
  roles.value.some((r) => ['admin', 'pustakawan', 'staff'].includes(r)),
);
const canDelete = computed(() =>
  roles.value.some((r) => ['admin', 'pustakawan'].includes(r)),
);
const canLogReading = computed(() =>
  roles.value.some((r) =>
    ['admin', 'pustakawan', 'guru', 'wali_kelas', 'staff'].includes(r),
  ),
);

type LibTab = 'books' | 'loans' | 'reading';
function resolveTab(raw: unknown): LibTab {
  if (raw === 'books' || raw === 'loans' || raw === 'reading') return raw;
  return 'books';
}

const activeTab = ref<LibTab>(resolveTab(route.query.tab));
watch(
  () => route.query.tab,
  (next) => {
    if (next !== undefined) activeTab.value = resolveTab(next);
  },
);

const books = ref<LibraryBookItem[]>([]);
const loans = ref<BookLoanItem[]>([]);
const readingLogs = ref<ReadingLogItem[]>([]);
const students = ref<StudentDirectoryItem[]>([]);
const loading = ref(true);
const loadError = ref('');

async function loadAll(): Promise<void> {
  loading.value = true;
  loadError.value = '';
  try {
    const [booksRes, loansRes, logsRes, studentsRes] = await Promise.all([
      $fetch<{ books: LibraryBookItem[] }>('/api/v1/library/books'),
      $fetch<{ loans: BookLoanItem[] }>('/api/v1/library/loans'),
      $fetch<{ logs: ReadingLogItem[] }>('/api/v1/library/reading-logs'),
      $fetch<{ students: StudentDirectoryItem[] }>('/api/v1/academic/students').catch(
        () => ({ students: [] }),
      ),
    ]);
    books.value = booksRes.books;
    loans.value = loansRes.loans;
    readingLogs.value = logsRes.logs;
    students.value = studentsRes.students;
  } catch (err) {
    loadError.value = extractApiErrorMessage(err, 'Gagal memuat data perpustakaan.');
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void loadAll();
});
</script>

<template>
  <div class="space-y-5">
    <section class="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <span
          class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
          style="background-color: var(--brand-tint); color: var(--brand-primary)"
        >
          Tahap 4 · Literasi & Perpustakaan
        </span>
        <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Perpustakaan Sekolah
        </h1>
        <p class="mt-1 text-sm text-slate-600">
          Kelola katalog buku lama/baru, transaksi peminjaman, dan catatan bacaan murid.
        </p>
      </div>
    </section>

    <div
      v-if="loadError"
      role="alert"
      class="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
    >
      {{ loadError }}
    </div>

    <template v-else>
      <div class="ui-tabs" role="group" aria-label="Bagian modul perpustakaan">
        <button type="button" :aria-pressed="activeTab === 'books'" class="ui-tab" @click="activeTab = 'books'">
          <span>Katalog Buku</span>
          <span class="ui-tab-count">{{ books.length }}</span>
        </button>
        <button type="button" :aria-pressed="activeTab === 'loans'" class="ui-tab" @click="activeTab = 'loans'">
          <span>Peminjaman</span>
          <span class="ui-tab-count">{{ loans.length }}</span>
        </button>
        <button type="button" :aria-pressed="activeTab === 'reading'" class="ui-tab" @click="activeTab = 'reading'">
          <span>Catatan Bacaan</span>
          <span class="ui-tab-count">{{ readingLogs.length }}</span>
        </button>
      </div>

      <div
        v-if="loading"
        class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500"
      >
        Memuat data perpustakaan...
      </div>

      <LibraryBooksSection
        v-else-if="activeTab === 'books'"
        :books="books"
        :can-manage="canManage"
        :can-delete="canDelete"
        @changed="loadAll"
      />
      <LibraryLoansSection
        v-else-if="activeTab === 'loans'"
        :books="books"
        :loans="loans"
        :students="students"
        :can-manage="canManage"
        @changed="loadAll"
      />
      <LibraryReadingLogsSection
        v-else
        :books="books"
        :logs="readingLogs"
        :students="students"
        :can-create="canLogReading"
        :can-delete="canDelete"
        @changed="loadAll"
      />
    </template>
  </div>
</template>
