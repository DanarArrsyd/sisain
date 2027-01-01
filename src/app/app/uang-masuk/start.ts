/** Hanya di memori, karena halaman offline berpindah tanpa membawa isi alamat. */
let salary = false;

/** Dipanggil setiap tautan ke Uang masuk, supaya pilihan sebelumnya tidak terbawa. */
export const startIncome = (isSalary: boolean) => {
  salary = isSalary;
};
export const startsWithSalary = () => salary;
