<script setup lang="ts">
import type { PublicPpdbStatusView, PublicSiteBundle } from '~/types/public-site';

definePageMeta({ layout: 'public' });

const { data } = await useFetch<PublicSiteBundle>('/api/v1/public/site', {
  key: 'public-school-site',
});

useHead(() => ({
  title: `${data.value?.tenant.name || 'Profil Sekolah'} — PPDB & Informasi Publik`,
}));

const profile = computed(() => data.value?.profile);
const tenantInfo = computed(() => data.value?.tenant);
const openJobs = computed(() => data.value?.openJobs ?? []);

const ppdbForm = reactive({
  studentFullName: '',
  birthDate: '',
  gender: 'L' as 'L' | 'P',
  previousSchool: '',
  guardianName: '',
  guardianPhone: '',
  address: '',
});

const submitting = ref(false);
const submitError = ref('');
const submittedResult = ref<PublicPpdbStatusView | null>(null);

async function submitPpdb() {
  submitError.value = '';
  submitting.value = true;
  try {
    const res = await $fetch<{ application: PublicPpdbStatusView }>(
      '/api/v1/public/ppdb',
      { method: 'POST', body: { ...ppdbForm } },
    );
    submittedResult.value = res.application;
    ppdbForm.studentFullName = '';
    ppdbForm.birthDate = '';
    ppdbForm.previousSchool = '';
    ppdbForm.guardianName = '';
    ppdbForm.guardianPhone = '';
    ppdbForm.address = '';
  } catch (err: unknown) {
    submitError.value =
      (err as { data?: { message?: string | string[] } })?.data?.message?.toString() ||
      'Gagal mengirim formulir PPDB.';
  } finally {
    submitting.value = false;
  }
}

const lookupCode = ref('');
const lookupResult = ref<PublicPpdbStatusView | null>(null);
const lookupError = ref('');
const lookingUp = ref(false);

async function checkStatus() {
  lookupError.value = '';
  lookupResult.value = null;
  if (!lookupCode.value.trim()) return;
  lookingUp.value = true;
  try {
    const res = await $fetch<{ application: PublicPpdbStatusView }>(
      `/api/v1/public/ppdb/status/${encodeURIComponent(lookupCode.value.trim())}`,
    );
    lookupResult.value = res.application;
  } catch (err: unknown) {
    lookupError.value =
      (err as { data?: { message?: string } })?.data?.message ||
      'Kode pendaftaran tidak ditemukan.';
  } finally {
    lookingUp.value = false;
  }
}

function statusLabel(status: PublicPpdbStatusView['status']): string {
  const map: Record<PublicPpdbStatusView['status'], string> = {
    submitted: 'Diterima Sistem (Menunggu Verifikasi)',
    verified: 'Terverifikasi',
    accepted: 'Diterima',
    rejected: 'Belum Diterima',
  };
  return map[status];
}
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="bg-gradient-to-br from-blue-700 via-blue-800 to-slate-900 py-14 text-white">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <span class="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          Jenjang {{ tenantInfo?.levelCode || 'SD' }}
        </span>
        <h1 class="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {{ tenantInfo?.name || 'Sekolah' }}
        </h1>
        <p class="mt-2 max-w-2xl text-base text-blue-100">
          {{ profile?.tagline || 'Membangun generasi berkarakter, cerdas, dan peduli.' }}
        </p>
        <div class="mt-6 flex flex-wrap gap-3">
          <a href="#ppdb" class="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-blue-800 shadow hover:bg-blue-50">
            Daftar PPDB {{ profile?.ppdbAcademicYear || '' }}
          </a>
          <a href="#lowongan" class="rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
            Info Lowongan ({{ openJobs.length }})
          </a>
        </div>
      </div>
    </section>

    <div class="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
      <!-- Profil Sekolah -->
      <section id="profil" class="grid gap-6 md:grid-cols-3">
        <div class="ui-card space-y-3 p-6 md:col-span-2">
          <h2 class="text-lg font-bold text-slate-900">Tentang Sekolah</h2>
          <p class="whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {{ profile?.about || 'Informasi profil sekolah dapat dilengkapi oleh admin melalui menu Profil Sekolah.' }}
          </p>
          <div class="grid gap-4 pt-3 sm:grid-cols-2">
            <div class="rounded-xl bg-slate-50 p-4">
              <h3 class="text-xs font-bold uppercase tracking-wider text-blue-700">Visi</h3>
              <p class="mt-1 whitespace-pre-line text-sm text-slate-700">
                {{ profile?.vision || '-' }}
              </p>
            </div>
            <div class="rounded-xl bg-slate-50 p-4">
              <h3 class="text-xs font-bold uppercase tracking-wider text-blue-700">Misi</h3>
              <p class="mt-1 whitespace-pre-line text-sm text-slate-700">
                {{ profile?.mission || '-' }}
              </p>
            </div>
          </div>
        </div>

        <div class="ui-card space-y-3 p-6">
          <h2 class="text-lg font-bold text-slate-900">Kontak & Lokasi</h2>
          <dl class="space-y-2 text-sm">
            <div>
              <dt class="text-xs font-semibold text-slate-500">Alamat</dt>
              <dd class="text-slate-800">{{ profile?.address || '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold text-slate-500">Telepon</dt>
              <dd class="text-slate-800">{{ profile?.phone || '-' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold text-slate-500">Email</dt>
              <dd class="text-slate-800">{{ profile?.email || '-' }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <!-- PPDB -->
      <section id="ppdb" class="grid gap-6 lg:grid-cols-3">
        <div class="ui-card space-y-4 p-6 lg:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-lg font-bold text-slate-900">
                Pendaftaran Murid Baru (PPDB) {{ profile?.ppdbAcademicYear || '' }}
              </h2>
              <p class="text-xs text-slate-500">
                {{ profile?.ppdbInfo || 'Isi data calon murid dengan benar.' }}
              </p>
            </div>
            <span
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="profile?.ppdbOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'"
            >
              {{ profile?.ppdbOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup' }}
            </span>
          </div>

          <div
            v-if="submittedResult"
            class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            <p class="font-bold">Pendaftaran Berhasil Dikirim!</p>
            <p class="mt-1">
              Simpan kode registrasi Anda untuk mengecek status:
              <span class="rounded bg-white px-2 py-0.5 font-mono font-bold text-emerald-800">
                {{ submittedResult.registrationCode }}
              </span>
            </p>
          </div>

          <form v-if="profile?.ppdbOpen" class="space-y-4" @submit.prevent="submitPpdb">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="ui-label">Nama Lengkap Calon Murid</label>
                <input v-model="ppdbForm.studentFullName" type="text" class="ui-input" required>
              </div>
              <div>
                <label class="ui-label">Tanggal Lahir</label>
                <input v-model="ppdbForm.birthDate" type="date" class="ui-input" required>
              </div>
              <div>
                <label class="ui-label">Jenis Kelamin</label>
                <select v-model="ppdbForm.gender" class="ui-input">
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label class="ui-label">Asal TK / Sekolah (Opsional)</label>
                <input v-model="ppdbForm.previousSchool" type="text" class="ui-input">
              </div>
              <div>
                <label class="ui-label">Nama Orang Tua / Wali</label>
                <input v-model="ppdbForm.guardianName" type="text" class="ui-input" required>
              </div>
              <div>
                <label class="ui-label">No. Telepon / WhatsApp Wali</label>
                <input v-model="ppdbForm.guardianPhone" type="text" class="ui-input" required>
              </div>
            </div>
            <div>
              <label class="ui-label">Alamat Tempat Tinggal</label>
              <input v-model="ppdbForm.address" type="text" class="ui-input">
            </div>
            <p v-if="submitError" class="text-sm text-rose-600">{{ submitError }}</p>
            <button type="submit" class="ui-btn-primary" :disabled="submitting">
              {{ submitting ? 'Mengirim...' : 'Kirim Pendaftaran PPDB' }}
            </button>
          </form>
        </div>

        <!-- Cek Status PPDB -->
        <div class="ui-card space-y-4 p-6">
          <h3 class="text-base font-bold text-slate-900">Cek Status PPDB</h3>
          <p class="text-xs text-slate-500">
            Masukkan kode registrasi (contoh: <code>PPDB-2026-0001</code>).
          </p>
          <form class="space-y-3" @submit.prevent="checkStatus">
            <input
              v-model="lookupCode"
              type="text"
              class="ui-input uppercase"
              placeholder="PPDB-2026-0001"
              required
            >
            <button type="submit" class="ui-btn-secondary w-full" :disabled="lookingUp">
              {{ lookingUp ? 'Mencari...' : 'Cek Status' }}
            </button>
          </form>
          <p v-if="lookupError" class="text-xs text-rose-600">{{ lookupError }}</p>
          <div v-if="lookupResult" class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
            <p class="font-mono font-bold text-slate-900">{{ lookupResult.registrationCode }}</p>
            <p class="font-medium text-slate-800">{{ lookupResult.studentFullName }}</p>
            <p class="text-blue-700 font-semibold">{{ statusLabel(lookupResult.status) }}</p>
            <p v-if="lookupResult.reviewNote" class="text-slate-600">
              Catatan: {{ lookupResult.reviewNote }}
            </p>
          </div>
        </div>
      </section>

      <!-- Info Lowongan Kerja -->
      <section id="lowongan" class="space-y-4">
        <h2 class="text-lg font-bold text-slate-900">Info Lowongan Guru & Staff</h2>
        <div v-if="!openJobs.length" class="ui-card p-6 text-center text-sm text-slate-500">
          Saat ini belum ada lowongan terbuka.
        </div>
        <div v-else class="grid gap-4 md:grid-cols-2">
          <article v-for="job in openJobs" :key="job.id" class="ui-card space-y-2 p-5">
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-bold text-slate-900">{{ job.title }}</h3>
              <span class="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-blue-700">
                {{ job.roleType }} · {{ job.employmentType }}
              </span>
            </div>
            <p class="whitespace-pre-line text-sm text-slate-600">{{ job.description }}</p>
            <p v-if="job.requirements" class="whitespace-pre-line text-xs text-slate-500">
              <span class="font-semibold text-slate-700">Persyaratan:</span> {{ job.requirements }}
            </p>
            <div class="flex flex-wrap justify-between gap-2 pt-2 text-xs text-slate-500">
              <span v-if="job.deadline">Batas: {{ job.deadline }}</span>
              <span v-if="job.contactInfo">Kontak: {{ job.contactInfo }}</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>
