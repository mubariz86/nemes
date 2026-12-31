// Yeniliklər pəncərəsi. Hər yeni versiyada ən yuxarıya bir sətir əlavə olunur.
// all: hamı görür. admin: yalnız ən azı bir qrupun admini olan adam görür.
// Proqram sahibinə aid dəyişikliklər (statistika kimi) bura yazılmır.
export const NEWS = [
  { v: '1.7', all: ['Yeni versiya çıxanda Nemes özü xəbər verir və nəyin dəyişdiyini göstərir.'] },
  { v: '1.5', all: ['Başqasının yazdığı xərc sizə səhv görünürsə, “Etiraz et” basa bilərsiniz.', 'Admin xərcinizi hesaba almasa, sizə xəbərdarlıq gəlir.'], admin: ['“Hesaba alma”: səhv yazılmış xərci səbəb göstərib hesabdan çıxara bilərsiniz.'] },
  { v: '1.4', all: ['Ümumi kassa: əvvəlcədən yığılan pulu, nə qədər xərcləndiyini və qalığı hamı görür.'], admin: ['Kassanı “Xərclər” bölməsindən açıb kassiri seçə bilərsiniz.'] },
  { v: '1.3', all: ['Xərcə şərh yazmaq və çek şəkli əlavə etmək olur.', 'Qalereyada şəkilləri bəyənmək olur.', '“Səfərin yekunu” pulun nəyə getdiyini göstərir.'], admin: ['Səfər bitəndə onu bağlaya bilərsiniz.'] }
];
export const cmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
