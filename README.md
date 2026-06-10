# Wahlorientierungshilfe - Static Website
Eine vereinfachte statische Variante des Wahlorientierungsporjekts für das STZ-Kladow, die Webseite wird mithilfe von Jinja2 pre-renderd.

## Projektstruktur

```
├── templates/                          # Jinja2 Templates
│   ├── election.html                   # Quiz-Seite
│   ├── index.html                      # Homepage
│   ├── partei.html                     # Partei-Profil
│   └── partei-overview.html            # Partei-Übersicht
|                       
├── static/                             # Statische Assets
│   ├── css/                            # Stylesheets
│   ├── js/                             # JavaScript
│   ├── data/                           # Datenquellen
│   │   └── elections.json              
|   |               
│   └── img/                            # Bilder
|
├── scripts/                            # Build-Scripts
│   └── build.py                        # Haupt-Build-Script
|
└── dist/                               # Build-Output (generiert)
```

## Build-Prozess

### Voraussetzungen

- Python 3.7+
- Jinja2: `pip install jinja2`

### Website bauen

Wichtig: Damit eine HTML-Seite aus dem templates Ordner übernommen wird, muss diese im build.py Script registriert werden.
Beispiel:
```py
index_template = env.get_template("index.html")
index_html = index_template.render()
(OUT / "index.html").write_text(index_html, encoding="utf-8")
```

```bash
python scripts/build.py
```

Dies erstellt den `dist/` Ordner mit allen gerenderten HTML-Seiten und kopierten Assets.

### Lokal testen

```bash
python -m http.server 8000 -d dist
```

Dann im Browser öffnen: http://localhost:8000

## Daten bearbeiten

Zum anpassen der Daten `static/data/elections.json` bearbeiten.
- Fragen hinzuzufügen / ändern
- Antworten und Begründungen aktualisieren
- Parteien verwalten

Struktur:
```json
{
  "questions": [
    {
      "id": "q1",
      "question": "...",
      "rating_type": "agree_disagree"
    }
  ],
  "parties": [
    {
      "uid": "mueller",
      "name": "Max Müller",
      "party": "...",
      "description": "...",
      "image": "img/parties/mueller.jpg",
      "responses": [
        {
          "question_id": "q1",
          "answer": 1,
          "justification": "..."
        }
      ]
    }
  ]
}
```

## Technische Details

### Begründung Pre-Rendering

- **SEO**: Suchmaschinen sehen vollständigen Content
- **Performance**: Kein Laden von JSON zur Laufzeit
- **Kein JavaScript nötig**: Funktioniert auch ohne JS (außer Quiz-Logik)
- **Static Hosting**: Einfaches Hosting ohne Server

### Ablauf mit Pre-Rendering

1. `build.py` lädt `elections.json`
2. Rendert Jinja2-Templates mit den Daten
3. Bettet Daten als `window.__ELECTION_DATA` in die Quiz-Seite ein
4. Erstellt für jede Partei eine eigene HTML-Seite
5. Kopiert alle statischen Assets nach `dist/`

### JavaScript-Integration

Die Quiz-Seite erhält die Daten über:

```html
<script>
window.__ELECTION_DATA = {{ data | tojson | safe }};
</script>
```

Das JavaScript-File liest dann:

```javascript
electionData = window.__ELECTION_DATA;
```

**Keine fetch()-Anfragen mehr nötig!**

---

## 📋 ToDo:
[] Styling (Wahlorientierung), auf einheitliches Styling achten
[] Parteien Übersicht - mit allen Parteien
[] Parteien Profile - mit Infotext etc.
[] Parteien Partei Übersicht - für alle vertretenden Parteien
[] Parteien Partei Profil - mit Infotext etc. 
[] Datenschutz-Seite erstellen, Platzhalter
[] Impressum erstellen, Platzhalter
[] Logos, Bilder einfügen