// 🚨 GANTI URL INI dengan URL Web App Apps Script Anda!
const GOOGLE_SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbwTaDuAPv8aDEyRkRP4NXFcrFvl2468LKzP87fP-bTeRoWPHvBh6n7n6T5TYXddRa5_/exec'; 

let allPesticidesData = []; // Menyimpan semua data mentah
// Definisi ID filter dan kunci data yang sesuai (harus sesuai dengan header Google Sheet)
const FILTER_DEFINITIONS = {
    'bahan-aktif': { key: 'Bahan Aktif', defaultText: '-- Pilih Bahan Aktif --' },
    'merk-dagang': { key: 'Merk Dagang', defaultText: '-- Pilih Merk Dagang --' },
    'jenis-komoditi': { key: 'Tanaman', defaultText: '-- Pilih Komoditi --' }, 
    'jenis-hama': { key: 'OPTS Sasaran', defaultText: '-- Pilih Hama --' }   
};
const filterIds = Object.keys(FILTER_DEFINITIONS);

// --- Fungsi Utama untuk Mengambil Data ---
async function fetchPesticideData() {
    try {
        const response = await fetch(GOOGLE_SHEET_API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        allPesticidesData = data; 
        
        // Saat pertama kali load, isi semua filter dengan semua data (changedElementId = null)
        populateFilters(allPesticidesData, null); 
        displayTable(allPesticidesData);

    } catch (error) {
        console.error("Gagal mengambil data dari Google Sheet:", error);
        alert("Gagal memuat data pestisida. Cek koneksi atau URL Apps Script.");
    }
}

// --- Fungsi untuk Mengisi Ulang Filter Dropdown (Mekanisme Refresh) ---
function populateFilters(data, changedElementId) {
    
    filterIds.forEach(id => {
        const filterDef = FILTER_DEFINITIONS[id];
        const selectElement = document.getElementById(id);

        // Abaikan filter yang baru saja diubah pengguna
        if (changedElementId && id === changedElementId) {
            return;
        }

        // Kumpulkan nilai unik dari data yang difilter
        const uniqueValues = new Set();
        data.forEach(item => {
            if (item[filterDef.key]) uniqueValues.add(item[filterDef.key]);
        });
        
        // Simpan nilai yang sedang dipilih
        const currentValue = selectElement.value;
        
        // Bersihkan dan isi ulang dropdown
        selectElement.innerHTML = `<option value="">${filterDef.defaultText}</option>`; 
        Array.from(uniqueValues).sort().forEach(item => {
            if (item && String(item).trim() !== '') {
                const option = document.createElement('option');
                option.value = item;
                option.textContent = item;
                selectElement.appendChild(option);
            }
        });

        // Coba kembalikan nilai yang dipilih jika masih ada (valid)
        if (uniqueValues.has(currentValue)) {
            selectElement.value = currentValue;
        } else {
            selectElement.value = ""; 
        }
    });
}

// --- Fungsi untuk Menerapkan Filter ---
function applyFilters(event) {
    
    // 1. Dapatkan nilai filter yang sedang aktif
    const activeFilters = {};
    filterIds.forEach(id => {
        const value = document.getElementById(id).value.toLowerCase();
        if (value) {
            activeFilters[id] = value;
        }
    });
    
    // 2. Lakukan pemfilteran data
    const filteredData = allPesticidesData.filter(item => {
        return filterIds.every(id => {
            const filterValue = activeFilters[id];
            const dataKey = FILTER_DEFINITIONS[id].key;
            
            // Periksa apakah item cocok dengan SEMUA filter yang aktif
            return !filterValue || (item[dataKey] && String(item[dataKey]).toLowerCase() === filterValue);
        });
    });

    // 3. Tampilkan hasil di tabel
    displayTable(filteredData);
    
    // 4. Update/Refresh opsi filter lainnya berdasarkan data yang difilter
    const changedElementId = event ? event.currentTarget.id : null;
    populateFilters(filteredData, changedElementId);
}

// --- Fungsi untuk Menampilkan Data di Tabel ---
function displayTable(data) {
    const tbody = document.querySelector('#pesticide-table tbody');
    tbody.innerHTML = ''; 

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Data tidak ditemukan.</td></tr>';
        return;
    }

    data.forEach(item => {
        const row = tbody.insertRow();
        
        row.insertCell().textContent = item['Bahan Aktif'] || '-';
        row.insertCell().textContent = item['Merk Dagang'] || '-';
        row.insertCell().textContent = item['Kelompok Pestisida'] || '-';
        row.insertCell().textContent = item['Tanaman'] || '-';
        row.insertCell().textContent = item['OPTS Sasaran'] || '-';
    });
}

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
    fetchPesticideData(); 

    // MENGATUR applyFilters untuk dijalankan SETIAP KALI nilai filter berubah
    filterIds.forEach(id => {
         document.getElementById(id).addEventListener('change', applyFilters);
    });

    // Tombol Refresh: memuat ulang data dari Google Sheet
    document.getElementById('refresh-button').addEventListener('click', fetchPesticideData);
});
