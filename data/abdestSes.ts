import type { AudioSource } from 'expo-audio';

/** Abdest ve gusül anlatımının ses kayıtları (anahtar: rehber-adım); scripts/abdest-ses.py yazar. Kaydı olmayan adımı telefonun sesi okur. */
export const ABDEST_SES: Record<string, AudioSource> = {
  'abdest-niyet': require('../assets/audio/abdest/niyet_abdest.mp3') as AudioSource,
  'abdest-eller': require('../assets/audio/abdest/eller.mp3') as AudioSource,
  'abdest-agiz': require('../assets/audio/abdest/agiz.mp3') as AudioSource,
  'abdest-burun': require('../assets/audio/abdest/burun.mp3') as AudioSource,
  'abdest-yuz': require('../assets/audio/abdest/yuz.mp3') as AudioSource,
  'abdest-sagkol': require('../assets/audio/abdest/sagkol.mp3') as AudioSource,
  'abdest-solkol': require('../assets/audio/abdest/solkol.mp3') as AudioSource,
  'abdest-bas': require('../assets/audio/abdest/bas.mp3') as AudioSource,
  'abdest-kulak': require('../assets/audio/abdest/kulak.mp3') as AudioSource,
  'abdest-boyun': require('../assets/audio/abdest/boyun.mp3') as AudioSource,
  'abdest-sagayak': require('../assets/audio/abdest/sagayak.mp3') as AudioSource,
  'abdest-solayak': require('../assets/audio/abdest/solayak.mp3') as AudioSource,
  'gusul-niyet': require('../assets/audio/abdest/niyet_gusul.mp3') as AudioSource,
  'gusul-eller': require('../assets/audio/abdest/eller.mp3') as AudioSource,
  'gusul-temizlik': require('../assets/audio/abdest/temizlik.mp3') as AudioSource,
  'gusul-agiz': require('../assets/audio/abdest/agiz.mp3') as AudioSource,
  'gusul-burun': require('../assets/audio/abdest/burun.mp3') as AudioSource,
  'gusul-abdest': require('../assets/audio/abdest/gusul_abdest.mp3') as AudioSource,
  'gusul-bas': require('../assets/audio/abdest/gusul_bas.mp3') as AudioSource,
  'gusul-sag': require('../assets/audio/abdest/gusul_sag.mp3') as AudioSource,
  'gusul-sol': require('../assets/audio/abdest/gusul_sol.mp3') as AudioSource,
  'gusul-tum': require('../assets/audio/abdest/gusul_tum.mp3') as AudioSource,
  'gusul-ayak': require('../assets/audio/abdest/gusul_ayak.mp3') as AudioSource,
};
