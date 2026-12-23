# HeLP KN: SharePoint-Listen einrichten

Einmalig, durch Besitzer der Seite `https://bbsiiklde.sharepoint.com/sites/HeLP`. Die bisherige KN-App mit Google bleibt davon unberührt.

**Stand 23.12.2026:** Die sechs Listen und die SharePoint-Gruppe `KN Lehrkräfte` sind angelegt, die Rechte der Lehrkräfte sind gesetzt. Aufgaben, Config und Phasen sind übernommen. Offen sind Schritt 1, die Rechte des iPad-Kontos und Schritt 4.

## 1. Konto für die Prüfungs-iPads (Admin)

- Konto anlegen, z. B. `kn-pruefung@…`, mit A1-Lizenz (SharePoint).
- **Kein** Mitglied der HeLP-Seite, eines Teams oder einer Schüler- oder Lehrkräftegruppe.
- Passwort läuft nicht ab. Über MFA entscheidet der Admin.
- Ist bei der App-Registrierung „HeLP Desk“ *Zuweisung erforderlich* aktiv, das Konto dort zuweisen.

## 2. Listen anlegen

1. `einrichten.html` öffnen und mit dem eigenen Schulkonto anmelden.
2. **Nur prüfen**: zeigt, was fehlt.
3. **Fehlende Listen anlegen**. Vorhandenes wird nie geändert oder gelöscht.

## 3. Rechte einstellen, bevor Daten hineinkommen

Neue Listen übernehmen zuerst die Rechte der HeLP-Seite. Deshalb **vor** dem Import der Aufgaben bei jeder Liste:

1. In der Tabelle **Rechte öffnen** → **Vererbung beenden**.
2. Alles außer den *Besitzern* entfernen.
3. **Berechtigungen erteilen** nach dieser Tabelle, die E-Mail-Einladung dabei abwählen.

| Liste | `KN Lehrkräfte` | iPad-Konto |
|---|---|---|
| `KN_Schueler` | Bearbeiten | Lesen |
| `KN_Config` | Bearbeiten | Lesen |
| `KN_Lobby` | Bearbeiten | **Mitwirken** (nicht Bearbeiten, das dürfte auch Listen verändern) |
| `KN_Aufgaben` | Bearbeiten | – |
| `KN_Ergebnisse` | Bearbeiten | – |
| `KN_Phasen` | Bearbeiten | – |

Schülergruppen bekommen auf keine der Listen Zugriff.

## 4. Mit dem iPad-Konto testen

In einem privaten Browserfenster `einrichten.html` öffnen, mit dem iPad-Konto anmelden und **Zugriff des iPad-Kontos testen**. Sichtbar sein dürfen nur `KN_Schueler`, `KN_Config` und `KN_Lobby`. Der Test liest nur; ob das Konto in die Lobby schreiben kann, zeigt sich erst mit der Schüler-Seite.

Kommt schon beim Öffnen der Seite „403“, darf das Konto die HeLP-Seite über Graph nicht ansprechen, obwohl es Rechte auf einzelne Listen hat. Dann **nicht** einfach das Konto zum Mitglied der HeLP-Seite machen, sondern melden: Die drei iPad-Listen kommen in dem Fall auf eine eigene kleine SharePoint-Seite.
