// Mesin potret lembar (SVG foreignObject -> canvas -> tekstur WebGL)
// sudah dihapus: canvas hasil foreignObject selalu tainted sehingga
// teksturnya ditolak GPU, dan raster potretnya berat di HP kelas
// menengah. Daun halaman sekarang DOM satu elemen (lihat
// src/components/PageLeaf.jsx). File ini dipertahankan sebagai
// penanda supaya tidak ada impor lama yang menggantung.
export {};
