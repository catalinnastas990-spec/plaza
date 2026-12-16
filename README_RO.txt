STOC BOTANICA — versiune reparată pentru iPhone + Gemini

CE S-A SCHIMBAT
- Stocul se afișează imediat; aplicația nu mai așteaptă IndexedDB ca să deseneze ecranul.
- Dacă IndexedDB nu este disponibil imediat, interfața rămâne utilizabilă prin salvare locală.
- Deschiderea fișierului HTML local nu mai lasă mesajul AI blocat în „Verific conexiunea”.
- Verificarea serverului expiră după 7 secunde și arată un mesaj clar.
- Cererile AI expiră după 50 secunde și butonul Trimite se deblochează.
- Sunt incluse datele de backup cu 41 de automobile.
- `render.yaml` pregătește automat setările serviciului pentru Render.

FOARTE IMPORTANT
Deschiderea fișierului HTML din Downloads/Files în Chrome pe iPhone NU pornește serverul Gemini.
Pentru utilizare completă, aplicația trebuie deschisă de la adresa HTTPS publică a serverului. HTML-ul local este doar o copie de fișier și nu are endpointul /api/chat.

PUBLICARE PE RENDER
1. Descarcă și dezarhivează acest ZIP pe calculator.
2. Creează un repository nou pe GitHub și încarcă toate fișierele și folderele din `Stoc_Botanica_iPhone_Gemini_FIX2`.
3. Intră pe https://render.com și conectează-te cu GitHub.
4. Alege New > Blueprint, selectează repository-ul și confirmă serviciul din `render.yaml`.
5. Când Render cere `GEMINI_API_KEY`, introdu cheia creată la https://aistudio.google.com/app/apikey.
6. Așteaptă publicarea. Deschide URL-ul `https://...onrender.com` furnizat de Render.
7. Verifică să apară mesajul verde „Gemini AI conectat”.

INSTALARE PE IPHONE
1. Deschide linkul HTTPS al aplicației în Safari (nu fișierul HTML descărcat).
2. Apasă Share.
3. Alege Add to Home Screen / Adaugă la ecranul principal.
4. Apasă Add / Adaugă.
5. Pornește aplicația din noua pictogramă. Ai nevoie de internet pentru Gemini.

TEST
- În pagina HTTPS, verifică mesajul verde „Gemini AI conectat”.
- Apasă „Stoc activ”; trebuie să vezi automobilele.
- Apasă „Adaugă automobil”; formularul trebuie să se deschidă.
- În chat, scrie: „Ce SUV-uri automate avem sub 20.000 €?”

BACKUP
Fișierul `backup-stoc-41-automobile.json` este inclus în pachet. Importă-l în aplicație dacă stocul nu apare.

LIMITĂRI
- Stocul se păstrează local pe fiecare dispozitiv în această versiune; încă nu există sincronizare automată între iPhone și calculator.
- Nu am acces la iPhone-ul tău fizic pentru testare. Am verificat codul și sintaxa JavaScript; după publicare trebuie făcut testul final pe telefon.
