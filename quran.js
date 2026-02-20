// ============================================
// بيانات السور والآيات
// ============================================
let surahs = [];
let currentSurah = null;
let currentAyahIndex = 0;
let currentAyahs = [];

// ============================================
// تحميل السور
// ============================================
async function loadSurahs() {
    const select = document.getElementById('surahSelect');
    if (!select) return;

    try {
        const response = await fetch('https://api.alquran.cloud/v1/surah');
        const data = await response.json();
        surahs = data.data;
        
        surahs.forEach((surah, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = `${surah.number}. ${surah.englishName} - ${surah.name}`;
            select.appendChild(option);
        });

        select.addEventListener('change', async function() {
            const surahIndex = parseInt(this.value);
            if (surahIndex >= 0) {
                await loadSurah(surahIndex);
            }
        });

        // تحميل سورة الفاتحة تلقائياً عند تحميل الصفحة
        await loadSurah(0); // الفاتحة هي السورة الأولى (index 0)
        select.value = 0; // تحديد الفاتحة في القائمة المنسدلة
        
    } catch (error) {
        console.error('Error loading surahs:', error);
        showToast('حدث خطأ في تحميل السور');
    }
}

// ============================================
// تحميل سورة محددة
// ============================================
async function loadSurah(index) {
    try {
        const surah = surahs[index];
        const response = await fetch(`https://api.alquran.cloud/v1/surah/${surah.number}`);
        const data = await response.json();
        currentAyahs = data.data.ayahs;
        currentSurah = surah;
        currentAyahIndex = 0;
        
        displaySurahInfo();
        displayAyah();
        updateBookmarkButton();
    } catch (error) {
        console.error('Error loading surah:', error);
        showToast('حدث خطأ في تحميل السورة');
    }
}

// ============================================
// عرض معلومات السورة
// ============================================
function displaySurahInfo() {
    const surahInfo = document.getElementById('surahInfo');
    const surahName = document.getElementById('surahName');
    const surahDetails = document.getElementById('surahDetails');
    
    if (!surahInfo || !currentSurah) return;

    surahInfo.style.display = 'block';
    if (surahName) {
        surahName.textContent = currentSurah.name;
    }
    if (surahDetails) {
        surahDetails.textContent = `${currentSurah.englishName} - ${currentAyahs.length} آية - ${currentSurah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}`;
    }
}

// ============================================
// عرض الآية
// ============================================
function displayAyah() {
    if (!currentAyahs || currentAyahs.length === 0) return;
    
    const ayah = currentAyahs[currentAyahIndex];
    const container = document.getElementById('ayahContainer');
    
    if (!container) return;
    
    container.innerHTML = `
        <div class="ayah-text">${ayah.text}</div>
        <div class="ayah-info">سورة ${currentSurah.name} - الآية ${ayah.numberInSurah} من ${currentAyahs.length}</div>
    `;

    const prevBtn = document.getElementById('prevAyah');
    const nextBtn = document.getElementById('nextAyah');
    
    if (prevBtn) {
        prevBtn.disabled = currentAyahIndex === 0;
        prevBtn.style.opacity = currentAyahIndex === 0 ? '0.5' : '1';
    }
    if (nextBtn) {
        nextBtn.disabled = currentAyahIndex === currentAyahs.length - 1;
        nextBtn.style.opacity = currentAyahIndex === currentAyahs.length - 1 ? '0.5' : '1';
    }
}

// ============================================
// تغيير الآية
// ============================================
function changeAyah(direction) {
    if (!currentAyahs || currentAyahs.length === 0) return;
    
    currentAyahIndex += direction;
    if (currentAyahIndex < 0) currentAyahIndex = 0;
    if (currentAyahIndex >= currentAyahs.length) currentAyahIndex = currentAyahs.length - 1;
    
    displayAyah();
}

// ============================================
// حفظ العلامة
// ============================================
function saveBookmark() {
    if (!currentSurah || !currentAyahs || currentAyahs.length === 0) {
        showToast('لا توجد آية للحفظ');
        return;
    }

    const bookmark = {
        surahIndex: surahs.findIndex(s => s.number === currentSurah.number),
        surahNumber: currentSurah.number,
        surahName: currentSurah.name,
        ayahIndex: currentAyahIndex,
        ayahNumber: currentAyahs[currentAyahIndex].numberInSurah,
        timestamp: new Date().toISOString()
    };

    localStorage.setItem('quranBookmark', JSON.stringify(bookmark));
    showToast(`تم حفظ العلامة: ${currentSurah.name} - الآية ${bookmark.ayahNumber}`);
    updateBookmarkButton();
    updateBookmarkInfo();
}

// ============================================
// الذهاب للعلامة المحفوظة
// ============================================
async function goToBookmark() {
    const savedBookmark = localStorage.getItem('quranBookmark');
    
    if (!savedBookmark) {
        showToast('لا توجد علامة محفوظة');
        return;
    }

    try {
        const bookmark = JSON.parse(savedBookmark);
        
        // التأكد من أن السور محملة
        if (surahs.length === 0) {
            await loadSurahs();
            // انتظر قليلاً حتى تكتمل عملية التحميل
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        // البحث عن السورة
        const surahIndex = surahs.findIndex(s => s.number === bookmark.surahNumber);
        
        if (surahIndex === -1) {
            showToast('السورة المحفوظة غير موجودة');
            return;
        }

        // تحميل السورة
        await loadSurah(surahIndex);
        
        // الانتقال للآية المحفوظة
        if (bookmark.ayahIndex >= 0 && bookmark.ayahIndex < currentAyahs.length) {
            currentAyahIndex = bookmark.ayahIndex;
            displayAyah();
            
            // تحديث القائمة المنسدلة
            const select = document.getElementById('surahSelect');
            if (select) {
                select.value = surahIndex;
            }
            
            showToast(`تم الانتقال للعلامة: ${bookmark.surahName} - الآية ${bookmark.ayahNumber}`);
        } else {
            showToast('الآية المحفوظة غير موجودة');
        }
        
    } catch (error) {
        console.error('Error loading bookmark:', error);
        showToast('حدث خطأ في تحميل العلامة');
    }
}

// ============================================
// تحديث حالة زر الذهاب للعلامة
// ============================================
function updateBookmarkButton() {
    const goToBookmarkBtn = document.getElementById('goToBookmarkBtn');
    const savedBookmark = localStorage.getItem('quranBookmark');
    
    if (goToBookmarkBtn) {
        if (savedBookmark) {
            try {
                const bookmark = JSON.parse(savedBookmark);
                goToBookmarkBtn.disabled = false;
                goToBookmarkBtn.style.opacity = '1';
            } catch (e) {
                goToBookmarkBtn.disabled = true;
                goToBookmarkBtn.style.opacity = '0.5';
            }
        } else {
            goToBookmarkBtn.disabled = true;
            goToBookmarkBtn.style.opacity = '0.5';
        }
    }
}

// ============================================
// تحديث معلومات العلامة
// ============================================
function updateBookmarkInfo() {
    const bookmarkInfo = document.getElementById('bookmarkInfo');
    const savedBookmark = localStorage.getItem('quranBookmark');
    
    if (!bookmarkInfo) return;

    if (savedBookmark) {
        try {
            const bookmark = JSON.parse(savedBookmark);
            bookmarkInfo.style.display = 'block';
            bookmarkInfo.textContent = `علامة محفوظة: ${bookmark.surahName} - الآية ${bookmark.ayahNumber}`;
        } catch (e) {
            bookmarkInfo.style.display = 'none';
        }
    } else {
        bookmarkInfo.style.display = 'none';
    }
}

// ============================================
// تهيئة صفحة القرآن
// ============================================
function initQuran() {
    loadSurahs();
    updateBookmarkButton();
    updateBookmarkInfo();
}

// تشغيل التهيئة عند تحميل الصفحة
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initQuran);
} else {
    initQuran();
}
