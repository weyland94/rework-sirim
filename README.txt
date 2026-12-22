REWORK SIRIM - borang kongsi tanpa akaun Claude
================================================
Fail: wrangler.toml, schema.sql, seed.sql, src/index.js, public/index.html

LANGKAH DEPLOY (sekali sahaja)
1. Cloudflare -> Storage & Databases -> D1 -> Create database, nama: rework-sirim-db
   Salin "Database ID".
2. Dalam database itu, buka tab Console. Tampal isi schema.sql, tekan Execute.
   Kemudian tampal isi seed.sql (91 baris data sedia ada), tekan Execute.
3. Edit wrangler.toml: gantikan PASTE-YOUR-D1-DATABASE-ID-HERE dengan Database ID tadi.
4. GitHub: buat repo baru "rework-sirim", upload semua fail ini (kekalkan folder src dan public).
5. Cloudflare -> Workers & Pages -> Create -> Import a repository -> pilih repo itu -> Deploy.
6. Worker rework-sirim -> Settings -> Variables and Secrets -> Add:
   Type: Secret, Name: ACCESS_PIN, Value: PIN pilihan anda -> Deploy.
7. Buka alamat https://rework-sirim.<akaun-anda>.workers.dev , masukkan PIN.
   Kongsi alamat dan PIN dengan staf. Tiada akaun diperlukan.

CATATAN
- Sesiapa yang ada PIN boleh tambah, edit dan padam. Tukar PIN bila-bila masa di langkah 6.
- Jadual kemas kini sendiri setiap beberapa saat pada semua peranti.
- Projek ini berasingan daripada MyW. Tiada fail MyW diubah.
