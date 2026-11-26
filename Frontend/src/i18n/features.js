import { adminStrings } from './adminStrings';
import { useSettings } from '../context/SettingsContext';

export const featureStrings = {
  ar: {
    navLibrary: 'المكتبة',
    navAnnouncements: 'الإعلانات',

    libraryTitle: 'المكتبة العامة',
    librarySubtitle: 'كتب ومراجع وامتحانات سابقة ومحتوى متاح لكل الطلاب',
    librarySearch: 'ابحث عن كتاب أو مرجع أو امتحان...',
    libraryEmpty: 'لا توجد عناصر مطابقة للبحث',
    libraryOpen: 'فتح',
    libraryYear: 'السنة',

    announcementsTitle: 'لوحة الإعلانات',
    announcementsSubtitle: 'آخر الأخبار والإعلانات الخاصة بك وبكليتك ودفعتك',
    filterAll: 'الكل',
    filterGeneral: 'عام',
    filterCollege: 'كليتي',
    filterBatch: 'دفعتي',
    scopeGeneral: 'عام للجامعة',
    scopeCollege: 'خاص بالكلية',
    scopeBatch: 'خاص بالدفعة',
    important: 'مهم',
    noAnnouncements: 'لا توجد إعلانات في هذا التصنيف',
    admin: adminStrings.ar,
  },
  en: {
    navLibrary: 'Library',
    navAnnouncements: 'Announcements',

    libraryTitle: 'Public Library',
    librarySubtitle: 'Books, references, past exams and content open to all students',
    librarySearch: 'Search for a book, reference or exam...',
    libraryEmpty: 'No items match your search',
    libraryOpen: 'Open',
    libraryYear: 'Year',

    announcementsTitle: 'Announcements Board',
    announcementsSubtitle: 'Latest news for you, your college and your batch',
    filterAll: 'All',
    filterGeneral: 'General',
    filterCollege: 'My college',
    filterBatch: 'My batch',
    scopeGeneral: 'University-wide',
    scopeCollege: 'College',
    scopeBatch: 'Batch',
    important: 'Important',
    noAnnouncements: 'No announcements in this category',
    admin: adminStrings.en,
  },
};

export function useFeatureT() {
  const { locale } = useSettings();
  return featureStrings[locale] ?? featureStrings.ar;
}
