STOC BOTANICA — sincronizare diferențială

STRUCTURA
- public/index.html — structura paginii
- public/style.css — stilurile interfeței
- public/data.js — catalogul și datele inițiale
- public/app.js — logica interfeței
- public/sync-core.js — funcții reutilizabile pentru sincronizare
- server.js — API, Gemini și Supabase
- tests/sync.test.js — teste automate pentru sincronizare

SINCRONIZARE
- La pornire, aplicația citește stocul comun și compară versiunile locale cu cele din cloud.
- Trimite doar automobilele noi sau modificate local față de versiunea din cloud.
- Modificările se trimit într-o singură cerere PUT, maximum 250 de automobile per lot.
- Dacă nu există modificări, nu se face nicio cerere de scriere.
- Ștergerile sunt păstrate ca marcaje tombstone în cloud, astfel încât celelalte dispozitive să nu readauge accidental o mașină ștearsă. Ștergerile offline sunt retransmise automat la reconectare.
- Serverul acceptă ștergerea în lot prin DELETE /api/cars.

FOTOGRAFII
- La înlocuire, serverul adaugă un parametru unic URL-ului fotografiei pentru a evita afișarea imaginii vechi din cache.

ȘTERGERE
- Fișa fiecărui automobil salvat are butonul „Șterge automobilul”.
- Ștergerea cere confirmare și elimină automobilul din stocul local și comun. Offline, operația rămâne în așteptare.

TESTE
Rulează local: npm test

PUBLICARE ȘI VERIFICARE
Dacă repository-ul este conectat la Render cu auto-deploy, commitul declanșează publicarea.
După publicare:
1. Modifică o singură mașină și verifică sincronizarea.
2. Reîncarcă aplicația fără modificări: nu trebuie să retrimită întregul stoc.
3. Șterge o mașină de test și verifică dispariția ei pe celălalt dispozitiv.
4. Înlocuiește fotografia și verifică afișarea celei noi.

LIMITĂRI
- Sincronizarea folosește câmpul mod ca versiune numerică; la editări simultane câștigă timestamp-ul mai mare.
- Testele automate acoperă compararea și îmbinarea stocului. Integrarea reală cu Supabase și două dispozitive trebuie verificată după publicare.
- Datele inițiale de rezervă rămân în public/data.js.
