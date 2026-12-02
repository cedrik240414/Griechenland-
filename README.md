# LEGACY OF OLYMPUS

Ein Open-World-Spiel im antiken Griechenland, komplett im Browser (Three.js, alles prozedural erzeugt).

## Spielen

`index.html` im Browser öffnen (Doppelklick genügt – Three.js liegt lokal in `lib/`).
Alternativ über einen lokalen Server: `python3 -m http.server` und dann `http://localhost:8000`.

## Die Welt

Die Karte ist dem **echten Griechenland** nachgebildet (Küstenlinien nach Längen- und Breitengraden): Festland mit Attika, Böotien, Thessalien und Makedonien, die Peloponnes, Euböa, Kreta, die Kykladen, die Inseln der Ostägäis und die Küste Kleinasiens mit Troja.


- **Athen** mit Akropolis, Parthenon, Agora, der Werkstatt des Erfinders Heron (er baut ein „Auto“!) und Herrn Mara
- **Troja** mit Mauern und dem **Trojanischen Pferd**, **Rhodos** mit dem **Koloss**, **Ephesos** (Artemistempel), **Halikarnassos** (Mausoleum), **Milet, Samos, Kos, Chios, Delos, Korkyra, Stagira**
- **Marathon**, die **Thermopylen**, das Orakel von **Dodona**
- Odysseus mit gestrandetem Schiff an der Westküste – und irgendwo am Strand von Kreta liegt ein **UFO** …
- **Sirenenfelsen** im Ionischen Meer: Wer zu nah heransegelt, muss im Minispiel widerstehen
- **Piräus** – Hafen mit Fähre nach Kreta
- **Theben**, **Delphi** (Orakel), **Olympia** (Stadion), **Sparta**
- **Olymp** – der schneebedeckte Gipfel mit dem Schrein des Zeus
- **Kreta** – das Labyrinth des Minotauros
- **8 vergessene Tempel** in der Wildnis, bewacht von Tempelwächtern – darin liegen Relikte der Helden
- **Deine eigene Stadt** am Siedlungsplatz südwestlich von Athen
- **Inseln der Ägäis**: Thera (Vulkaninsel), Seriphos (Insel der Medusa), die Sireneninsel und Ithaka – erreichbar per Fähre ab Piräus oder mit deinem **eigenen Schiff**
- **Götter-Dungeons** mit Bossen: Unterwelt des Hades (Kerberos), Schmiede des Hephaistos (Talos), Grotte des Poseidon (Skylla), Hort der Medusa (Medusa) und die Höhle des Polyphem
- **7 Höhlen** und **9 alte Ruinen** voller Beute, bewacht von Wölfen, Skeletten und Schatten
- **Mythische Kreaturen**: Zentauren, Zyklopen, Harpyien, Tritonen, Schlangenkrieger, Feuergeister – und Chiron, der weise Kentaur

## Features

- Hauptquest in 12 Etappen, Kampf mit Schild-Block, Pferd, Schwimmen, Tag-/Nachtzyklus
- **Schatztruhen** in allen Tempeln: Drachmen, Ambrosia und 6 einzigartige Relikte
  (Schwert des Perseus, Helm des Achilles, Sandalen des Hermes, Amulett des Apollon, Schild der Athene, Gürtel des Herakles)
- **Göttliche Belohnungen**: Klinge des Hephaistos, Helm des Hades, Dreizack des Poseidon + Hippokamp (Seepferd zum Reiten übers Meer), Pegasus (fliegen!) + Haupt der Medusa (Feinde versteinern)
- **Tempelwachen** vor den Stadttempeln, feindliche **Tempelwächter** in den Ruinen
- **Stadt gründen und ausbauen**: Siedlung → Dorf → Kleinstadt → Polis. Jede Stufe baut neue Gebäude,
  bringt neue Bewohner und mehr Steuereinnahmen, die du am Grenzstein einsammelst
- Händler, Wettlauf in Olympia, 40 Amphoren zum Sammeln, Minikarte & Weltkarte, automatisches Speichern (bei „Neues Spiel“ kommt vorher die Frage „Bist du dir sicher?“)

## Heldenmenü, Waffen & Olympia

- **Heldenmenü** (**I** / 🎒): Upgrades (Lebenskraft, Stärke, Ausdauer, Schnelligkeit, Bogenschießen, Schildkunde – je 5 Stufen), **Rüstungs-Skins** (Athener Blau, Spartaner, Meereswächter, Schattenkrieger, Goldener Held, Olympiasieger, Herr der Unterwelt) und eine Ausrüstungsübersicht
- **Bogen** (**X** wechselt Schwert → Bogen → Keraunos): Pfeile fliegen dorthin, wo die Kamera zielt
- **Schild**: blockt nach vorne, im richtigen Moment geblockt = **Parade** (kein Schaden, Gegner betäubt), Angriff beim Blocken = **Schildstoß**
- **Olympische Spiele** beim Kampfrichter in Olympia: Stadionlauf, Wagenrennen, Speerwurf (Kraftanzeige), Bogenschießen auf Scheiben und Pankration gegen den Champion – mit Gold-, Silber- und Bronzemedaillen

## Die Prüfungen des Zeus (Nebenquest-Reihe)

Hermes in Olympia startet die Reihe: Alle 5 Olympia-Goldmedaillen → 3 Giganten am Olymp besiegen → die Altäre von Dodona, Lykaion und Ida entzünden → Zeus übergibt den **Keraunos** (Blitzschlag mit Kettenblitz, **V** = Blitz werfen) → letzte, sehr schwere Prüfung: **Typhon** im Gipfel der Stürme (rote Ringe = gleich schlägt der Blitz ein!) → Belohnung: die **Gestalt des Blitzadlers** (**U**), mit der man blitzschnell fliegt und Blitze schleudert.

## Die Prüfung der Kentauren

Besiege die 7 legendären Ungeheuer – Kerberos, Talos, Skylla, Medusa, Polyphem, den Nemeischen Löwen und den Kalydonischen Eber – und kehre zu **Chiron** am Pelion zurück. Er schenkt dir die **Gestalt des Kentauren** (**K**): rasend schnell an Land und mit kräftigen Speerstößen.

Admins haben Keraunos und Blitzadler von Anfang an.

## Tavernen, Händler & Nebenmissionen

- **14 begehbare Tavernen** (🍺 auf der Karte): antikes griechisches Essen (Gerstenbrot, Linsensuppe, Ziegenkäse mit Honig, Thunfisch, Kykeon, Krasis, in Sparta die Schwarze Suppe), Bett zum Heilen, **Söldner anheuern** (Speerträger, Hoplit, Spartanischer Veteran – bis zu 4 folgen dir und kämpfen mit), **Kopfgeldbrett** mit Gesetzlosen zum Jagen, Gerüchte und das eigene Kopfgeld begleichen
- **Fahndung**: Wer Stadtsoldaten erschlägt oder Städte erobert, wird gesucht (★–★★★★★) und von Stadtwachen gejagt. Abhauen, warten oder in der Taverne bezahlen.
- **Pferdeställe**: Thessalischer Rappe und Arabischer Schimmel
- **Wagenbauer Pelops** (Athen, Theben, Sparta, Ephesos, Troja): Bauernkarren, Reisewagen mit Dach, Streitwagen und der Goldene Prunkwagen
- **Schmiede**: Waffen (vom Bronzeschwert bis zum Xiphos des Champions), Holz- und Bronzeschild, Rüstungen (bis Hoplitenrüstung)
- **Start**: Man beginnt ohne Rüstung und ohne Schild, nur mit einem kleinen Dolch
- **Schiffsbauer** in Piräus, Kreta und Ithaka: Fischerboot, Handelsschiff, Trireme
- **3 Mythenwälder**: Hain der Dryaden, Wald von Nemea (Nemeischer Löwe), Kalydonischer Wald (Kalydonischer Eber) – mit Satyrn, Dryaden und einem Schatz
- **64 Gelehrte** (❓ auf der Karte) – darunter Sokrates, Platon, Pythagoras, Thales, Hippokrates, Homer, Sappho und Alexander an ihren echten Orten – stellen je **5 leichte Fragen über Griechenland** – wer mindestens 3 richtig hat, bekommt ein Geschenk (Schwert, Schild, Rüstung, Skins, Amulette, Schriftrollen, Ambrosia). Wer alle überzeugt, bekommt von **Athene die Aigis** und die **Gestalt der Sirene** (**J**: rasend schnell schwimmen, Angriff = betörender Gesang).
- **Eigene Stadt**: Bürger zu Soldaten ausbilden (Gefolge) und die Stadtwache trainieren (mehr Verteidiger gegen Eroberer)

## Mehrspieler & Städte

- **Städte-Menü** (Heldenmenü → 🏛 Städte): alle Städte mit Besitzer, Stufe und Bürgern. Fremden Städten – auch denen anderer Spieler – trittst du per Knopf bei (50 Drachmen), reist hin oder verlässt sie wieder.

- **Lobbys mit bis zu 30 Helden**: Im Menü eine Lobby wählen (automatisch, bestehende oder neue). Andere Spieler, ihre Reittiere und Schiffe sind in der Welt sichtbar, mit **Enter** wird gechattet.
- **7 Stadtplätze**: 4 freie Bauplätze (Heimat, Eleusis, Lebadeia, Chalkis – weit über die Karte verteilt) und 3 feindliche Poleis (Megara, Argos, Korinth).
- **Städten beitreten**: Für 50 Drachmen Tribut wirst du Bürger einer fremden Stadt (auch Megara, Argos, Korinth). Ihre Soldaten werden deine Verbündeten, du kannst beim Ausbau helfen und die Stadtwache mitfinanzieren. Herrscher können Bürger verbannen.
- **Städte erobern**: Besiege die Garnison einer fremden Stadt und erobere sie am Grenzstein. Du erhältst ihre Schatzkammer, ihre Steuern und kannst sie weiter ausbauen. Im Mehrspieler können andere Helden auch deine Städte erobern!
- **Schlafen am Lagerfeuer**: Nachts (ab 20 Uhr) kannst du dich an jedes Lagerfeuer (oder in dein eigenes Bett) legen. Offline beginnt sofort der Morgen. Online hat jede Lobby eine gemeinsame Tageszeit, und die Nacht wird erst übersprungen, wenn die Mehrheit der Helden schläft (bei 10 Spielern also 6). Eine Anzeige zeigt, wie viele schon schlafen; mit „Aufwachen“, bei einem Angriff oder am Morgen stehst du wieder auf.
- **Konto mit Name und Passwort**: Spielstand liegt in der Cloud – auf jedem Gerät weiterspielen. Rangliste auf der Weltkarte (**M**).
- **Admins** haben ein Admin-Menü (**P**): sich Drachmen geben, Spieler bannen/entbannen, andere zum Admin machen und frei herumfliegen.

Der Server läuft unter https://hellas-server.cedrikve.workers.dev, der Code liegt im Ordner [`server/`](server/README.md) (Cloudflare Worker). Ist er nicht erreichbar, läuft das Spiel als Einzelspieler.

## Grafik & Physik

- **Figuren:** runde Körper mit Hals, Händen, Füßen und Gesicht (Augen, Brauen, Nase, Mund), Ellbogen- und Kniegelenke, weichere Lauf- und Kampfanimationen. Pferde und Wölfe haben runde Körper und geknickte Beine.
- **Welt:** feine Bodenstruktur ohne Kachelmuster, Gesteinsschichten an steilen Hängen, wehendes Gras rund um den Spieler, Bäume aus mehreren Laubballen, die sich im Wind bewegen, Wasser mit Wellen, Glanz und Spiegelung am Horizont, leichter Dunst in der Ferne.
- **Physik:** Trägheit beim Loslaufen und Anhalten (zu Pferd stärker), bergauf langsamer und bergab schneller, kaum Steuerung in der Luft, realistischere Schwerkraft und Sprunghöhe, harte Landungen bremsen und verletzen ab etwa 11 m Fallhöhe, Treffer stoßen Spieler und Gegner zurück, weich nachgeführte Kamera.
- **Grafikstufe** im Startmenü: *Hoch* oder *Mittel (schneller)*. Auf Tablets ist *Mittel* voreingestellt. Die Stufe wird gespeichert und wirkt vollständig nach dem nächsten Laden.

## Kriegsgeräte, Straßen & Leben in der Welt

- **Kriegsmeister Demetrios** (Athen, Sparta, Korinth, Rhodos, Troja) verkauft echte Kriegsgeräte: **Skorpion** (Pfeilgeschütz, weite und genaue Bolzen), **Katapult** (Felsbrocken im Bogen, trifft ganze Gruppen) und **Rammbock** (überdachter Widder mit Bronzekopf). Mit N oder dem 🪨-Knopf rufen (bei mehreren Geräten zur Auswahl), mit der Kamera zielen, mit Angriff feuern. 🐎/R ruft danach wieder dein normales Pferd oder deinen Wagen.
- **Gepflasterte Straßen** mit Steinplatten und Meilensteinen verbinden die Städte.
- **Fuhrwerke** fahren über die Straßen, halten vor dir an und schimpfen, wenn du im Weg stehst.
- **Streitende Leute** in den Städten: Du kannst den Streit schlichten (Belohnung) oder anfeuern.
- Der Held trägt immer einen Helm, hat einen neuen Look und hält die Waffe in der rechten und den Schild in der linken Hand. Im Inventar stehen die Waffen rechts.
- Auf dem Touchscreen liegen Bogen und Blitz rechts bei Pferd, Karte und Adler.

## Neu: Mitfahren, Stadtverkauf, Söldner, Intro

- **Trireme für 10:** Segelt ein anderer Held mit seiner Trireme vorbei, kannst du mit E an Bord gehen (bis zu 9 Mitfahrer plus Kapitän). Mit E steigst du wieder aus; legt der Kapitän an, gehen alle an Land.
- **Stadt verkaufen:** In deiner eigenen Stadt gibt es „Stadt verkaufen“: die Hälfte aller Ausbaukosten plus 25 Drachmen pro Wachstufe, dazu die Schatzkammer. Die Gebäude verschwinden und der Platz wird wieder frei (eroberte Städte gehen an ihre alten Herren zurück).
- **Siedlungsplätze auf der Karte:** 🚩 freie Plätze (grün) und 🏛 Städte (gold = deine, blau = Bürger, rot = fremd) auf Minikarte und großer Karte.
- **Söldner in beliebiger Zahl:** In der Taverne gibst du ein, wie viele du willst – bis zu 100 Soldaten insgesamt (Gefolge + Stadtwachen), solange das Geld reicht. In deiner eigenen Stadt (Grenzstein oder Heldenmenü → Städte) kannst du eine beliebige Anzahl davon als **Stadtwache** stationieren: Sie stehen rund um die Stadt, greifen Feinde in der Nähe an und machen die Stadt online schwerer zu erobern. Mit „Wache holen“ kommen sie zurück ins Gefolge.
- **Inselstadt auf Lesbos:** Eine gewölbte Steinbrücke mit Pfeilern und Laternen verbindet die Insel mit dem Festland; im Westen liegt ein Holzsteg mit Fischerboot.
- **Zur eigenen Stadt reisen:** Taste H, der Knopf „🏛 Zu meiner Stadt“ auf der großen Karte oder im Heldenmenü. Dein Gefolge reist mit. Nicht im Kampf, in der Unterwelt oder während eines Wettkampfs.
- **Anlegen per Touch:** Beim Segeln erscheint unten der ⚓-Knopf (oder E); Land wird im Umkreis von 45 m gesucht.
- **SVE-Studios-Intro** mit Logo-Animation beim Start (antippen zum Überspringen).

## Tierwelt & Fabelwesen

- **Tiere mit eigenem Verhalten:** Hirsche grasen und flüchten, wenn du rennst. Wildpferde ziehen in Herden durch Thessalien, Argolis und Böotien und senken zum Fressen den Kopf. Braunbären greifen an, wenn du ihnen zu nahe kommst. Adler kreisen über den Bergen.
- **Pferde zähmen:** Langsam zu Fuß nähern und E drücken, dann 4 Sekunden ruhig bleiben. Seltene Rassen: Nisäisches Pferd und Goldmähne.
- **Pferdezucht:** Beim Stallmeister zwei eigene Pferde für 300 Drachmen paaren. Nach 3 Minuten kommt ein Zuchtpferd oder das schnelle Hellasblut zur Welt.
- **Hippogreif:** Auf einer einsamen Insel am Südwestrand der Karte. Langsam nähern, mit E verbeugen und still stehen. Danach fliegst du mit T, deutlich schneller als mit Pegasus.
- **Hydra von Lerna:** Im Sumpf bei Argos. Für jeden abgeschlagenen Kopf wachsen zwei nach, und sie heilt sich. Iolaos gibt dir eine Fackel, mit der die Wunden ausgebrannt werden. Belohnung: Pfeile mit Hydragift (+60 % Bogenschaden).

## Kampf, Arena & Gefolge

- **Ausrüstungsmenü** (⚔-Knopf oben rechts, Taste L oder Heldenmenü → Ausrüstung): Waffe, Bogen und Schild per Antippen wählen. Bögen: Jagdbogen, Kompositbogen (beim Schmied) und Silberbogen der Selene. Schilde: Holzschild, Bronzeschild und Aigis; du kannst den Schild auch ablegen.

- **Neue Waffen beim Schmied:** Speer (große Reichweite), Langschwert, Doppelaxt, Kriegshammer (wirft Gegner um) und Wurfspeere zum Werfen (10 Stück für 60 Drachmen). Gekaufte Waffen wechselst du im Heldenmenü.
- **Ausweichrolle:** Taste C oder der 💨-Knopf. Kurz unverwundbar, kostet Ausdauer.
- **Arena von Athen:** Fünf Wellen von Banditen bis zum Champion. Gold für jede Welle. Beim ersten Sieg gibt es die legendäre **Rüstung des Achilles** (−45 % Schaden, +130 Leben).
- **Befehle ans Gefolge:** Taste O oder 📯: folgen, Stellung halten oder alle Feinde angreifen. Bis zu 30 Söldner marschieren in Reihen.

## Waffen
Im Heldenmenü (I → Ausrüstung → Waffe) wählst du jederzeit eine deiner Waffen. Viele haben eine eigene Klingenfarbe, manche leuchten.
- **Beim Schmied** (nach Preis): Kurzschwert, Eisenschwert, Harpe, Kopis, Dory, Kriegskeule, Speer, Langschwert, Doppelaxt, Xiphos, Thrakische Sica, Rhomphaia, Kriegshammer, Sarissa, Streitaxt der Amazonen, Damaszener Klinge.
- **Beute großer Bosse** (beim ersten Sieg, zusätzlich zur Rüstung): Eberzahn-Speer, Löwenklaue, Labrys des Minotauros, Säbel des Piratenkapitäns, Skyllas Fangzahn, Giftklinge der Hydra, Schlangenschwert der Gorgo, Höllenklinge des Kerberos, Bronzehammer des Talos, Chimärenfeuer, Greifenschwinge, Speer des Ares, Sturmklinge des Typhon, Sonnenschwert des Apollon, Wächterspeer des Argos, Weltenhammer des Atlas, Zeitenaxt des Kronos.
- **Besondere:** Goldenes Schwert (Nebenquest), Keule des Herakles, Klinge des Hephaistos, Dreizack des Poseidon, Klinge des Olymp (stärkste Waffe).

## Rüstungen
Im Heldenmenü (I → Ausrüstung → Rüstung) wechselst du jederzeit zwischen allen Rüstungen, die du besitzt. Jede Rüstung hat ihr eigenes Aussehen (Farbe, Helm, Kamm, Umhang).
- **Beim Schmied:** Leinenpanzer, Lederrüstung des Jägers, Schuppenpanzer, Hoplitenrüstung, Bronzene Glockenrüstung, Spartanische Rüstung, Linothorax der Makedonen, Kataphrakten-Schuppenpanzer (70–1400 Drachmen).
- **Beute großer Bosse** (beim ersten Sieg): Eberhaut (Kalydonischer Eber), Fell des Nemeischen Löwen, Rüstung des Minotauros, Rüstung des Piratenkapitäns, Schuppenpanzer der Skylla, Hydraschuppen-Rüstung, Gorgonen-Rüstung (Medusa), Rüstung der Unterwelt (Kerberos), Bronzepanzer des Talos, Chimären-Panzer, Greifenfeder-Rüstung, Rüstung des Ares, Sturmpanzer des Typhon, Sonnenrüstung des Apollon, Rüstung der hundert Augen (Argos), Titanenpanzer des Atlas, Rüstung des Kronos.
- **Besondere:** Rüstung des Achilles (Arena), Rüstung des Olympioniken (alle 5 Goldmedaillen in Olympia), Rüstung der Schattengilde, Rüstung des Olymp (Götterwelt).

## Piraten & Seeschlachten

- **Secret:** Auf dem Hügel nordwestlich von Ephesos (über der Bucht) steht **Ahmed, der Zeitreisende** im Jogginganzug mit Cap und Goldkette. Er redet wie ein Jugendlicher von heute, erzählt, wie er aus dem Jahr 2026 in die Antike gereist ist – und schenkt dir seinen letzten Energy-Drink.
- **Piratenschiffe** kreuzen durch die Ägäis und greifen dich an, wenn du segelst. Sie schießen Brandkugeln auf dein Schiff. Der Rumpf wird angezeigt, und der Schiffsbauer repariert ihn für 30 Drachmen.
- **Schiffsgeschütz:** Beim Segeln feuert ⚔ einen Brandbolzen in Blickrichtung.
- **Entern:** Ist ein Schiff schwer beschädigt, fahr heran und drücke E. Du kämpfst an Deck gegen die Mannschaft samt Kapitän, nimmst die Beute und kehrst mit E auf dein Schiff zurück.
- **Insel der Piraten** zwischen Kreta und Rhodos mit Lager, Piraten und Piratenkapitän.
- **Nekronesos, die verfluchte Insel** im Südosten: Flüstern, Blitze und Untote, die sich nachts erheben. Nur nachts segelt das **Schiff des Todes** mit Geisterpiraten (großer Schatz beim Entern). Die verfluchte Truhe öffnet sich nur nachts.

## Geheime Orte

- **Versteckte Höhlen:** Unscheinbare Spalten im Fels mit Ranken. Sie stehen nicht auf der Karte, bis du sie findest, und führen zu geheimen Orten:
  - **Schatzkammer des Atreus** bei Mykene: fünf Hallen voller Gold, viele Truhen und ein riesiger Wächter. Legendäre Beute: die Keule des Herakles (+30 Schaden).
  - **Hypogaia, die Stadt unter der Erde:** Eine verborgene Zivilisation im Kristalllicht mit Ältestem, Händlerin (Kristall der Stärke) und Heilerin.
  - **Versteck der Schattengilde** bei Athen: Die Meisterin der Schatten vergibt 6 geheime Aufträge. Wer alle erfüllt, erhält das Gewand „Meister der Schatten“. Bei ihr gibt es auch die **Rüstung der Schattengilde** (−42 % Schaden, +110 Leben, Gegner bemerken dich erst auf halbe Entfernung): nach dem ersten Auftrag für 2500 Drachmen, nach allen 6 Aufträgen gratis. Im Heldenmenü (I → Ausrüstung → Rüstung) kannst du zwischen allen deinen Rüstungen wechseln. Admins sehen das Versteck als roten 🗡-Punkt auf Welt- und Minikarte und können sich im Admin-Menü (P) zum Eingang oder direkt hinein teleportieren.
- **Mondtempel der Selene** in den Bergen: öffnet sich nur nachts (20 bis 5 Uhr). Belohnung: Silberbogen der Selene (+80 % Bogenschaden).

## Fischen, Haus, Handel & kleine Quests

- **Fischen:** Fischer Nikias in Piräus verkauft eine Angel. Am Ufer oder Steg E drücken, bei „BISS!“ schnell nochmal E. Fänge: Sardine, Goldbrasse, Tintenfisch, Thunfisch und ganz selten der Goldene Fisch des Poseidon.
- **Kochen:** In Tavernen, am Lagerfeuer oder an deinem Herd: Gebratener Fisch, Fischeintopf (schnelle Heilung) oder Festmahl (+20 % Schaden). Gegessen wird im Heldenmenü.
- **Eigenes Haus in Athen:** Makler Eumenes verkauft es für 800 Drachmen. Drinnen richtest du es ein: Bett (schlafen bis zum Morgen), Herd (kochen), Truhe (täglich 1 Ambrosia), Statue der Athene, Teppich, Tisch, Waffenständer und Olivenbäumchen.
- **Handel:** Händler in Athen, Korinth, Sparta, Rhodos, Ephesos, Troja und Kreta. Olivenöl, Wein, Keramik, Marmor, Gewürze und Purpur sind je nach Stadt billig oder gefragt. Mit Karren oder Schiff passt mehr Ladung drauf.
- **Überfälle:** Banditen überfallen manchmal ein Dorf in deiner Nähe (🔥 auf der Karte). Die Bewohner fliehen; besiegst du die Plünderer, gibt es Gold.
- **Kleine Quests:** Herold Stentor an der Agora in Athen hat 12 Aufträge, darunter „Der verschwundene Händler“, „Der Verräter Spartas“, „Das goldene Schwert“ und „Der Wächter der Unterwelt“. Aktive Quests stehen mit 📜 auf der Karte.

## Lebendige Welt

- In den Tavernen sitzen Gäste und trinken Wein. Auf den Marktplätzen spielen Kinder Fangen (bei Überfällen verstecken sie sich), und Soldaten trainieren in Sparta, Athen und Theben mit Schwert und Schild.
- Fischer flicken am Ufer ihre Netze, Gläubige knien vor den Tempeln in Delphi und Olympia, und im Hafen von Piräus hämmern Arbeiter an einem Schiff.
- Händler ziehen mit beladenen Eseln über die Straßen, und Wildpferde trinken am Wasser.
- Nachts sitzen in den Städten Menschen am Lagerfeuer und erzählen sich Geschichten.

## Das Portal des Olymp & die Götterwelt

- **Fortschritt in Prozent** (Heldenmenü → Inventar): Hauptquest, Prüfungen des Zeus, alle Nebenquests, alle Bosse und alle Höhlen und geheimen Orte. Antippen zeigt, was noch fehlt.
- **Bei 100 %** erscheint draußen im Meer am Westrand der Welt das **Portal des Olymp**. Vorher ist es unsichtbar, und die Götterwelt lässt sich weder per Schiff noch fliegend erreichen.
- **Wolkentempel:** Zeus hat deinen Weg verfolgt, doch du musst dich noch einmal beweisen. Deine Soldaten bleiben zurück. Überzeuge die **4 Weisen** (je mindestens 4 von 5 Fragen) und gewinne **5 Bosskämpfe allein**: Ares, die Chimära, Apollon, der Greif und Kronos.
- Im Wolkentempel sind Verwandlungen gesperrt, solange die Prüfungen laufen. Stirbst du dort, holt dich Zeus zurück in den Tempel, und du kannst den Kampf neu starten. Ein laufender Kampf überlebt auch ein automatisches Update; Updates warten ohnehin, bis ein Bosskampf vorbei ist.
- **Belohnung:** die **Klinge des Olymp** (95 Schaden, stärkste Waffe) und der **Drache des Olymp** (Y oder 🐉), die stärkste Verwandlung: ein aschgrauer Wyvern mit Stachelkrone, der am Boden auf seinen Flügelknöcheln läuft und im Flug die Beine nach hinten streckt. Er ist blitzschnell an Land, im Wasser und in der Luft und speit Feuer. Schwanz und Hals bewegen sich, ab und zu streckt er den Hals weit nach vorne. Mit X bzw. 🚀 gibt es einen Boost mit Feuerspur. Mit Q bzw. ☄️ schießt er Feuerkugeln, die automatisch auf Gegner vor ihm zielen und beim Aufprall mit Flächenschaden explodieren. In der Luft hält er die Höhe; mit C bzw. ⤓ sinkt er. Im Wasser schwimmt er mit erhobenem Kopf: die Flügel ziehen im Brustschwimm-Takt durchs Wasser, die Beine paddeln, der Schwanz schlängelt, und Gischt spritzt auf. Die Götterwaffen Keule des Herakles, Klinge des Hephaistos und Dreizack des Poseidon stehen nach dem Fund im Heldenmenü unter Ausrüstung → Waffe und lassen sich dort ausrüsten (ihr Relikt-Bonus gilt weiter für alle Waffen).
- Alle Flugformen (Drache, Blitzadler, Pegasus, Hippogreif) neigen sich in Kurven zur Seite wie ein Flugzeug. Danach kehren deine Soldaten zurück.
- Die **Gestalt der Titanen** (riesig, doppelter Schaden, halber erlittener Schaden) bekommst du, wenn du Atlas in der Götterwelt besiegst. Der Titan hat einen eigenen Knopf 🗿 (Taste 0) direkt neben dem Drachen-Knopf 🐉 (Taste Y) – ein Antippen verwandelt dich, nochmal Antippen verwandelt zurück.
- **Die Götterwelt:** echte Inseln mit unregelmäßigen Formen, Sandstränden, Palmen, Büschen und Blumen, die frei auf einem Wolkenmeer schwimmen. Hinüber kommst du schwimmend, segelnd (dein Schiff fährt auch auf dem Wolkenmeer) oder fliegend. Dazu gehören:
  - der Fuß der Himmelsranke: eine riesige Bohnenranke mit einem Pfad nach oben zur Insel der Goldenen Glocke,
  - Olympia Celestis, die Stadt der Götter, mit weißen Kuppelhäusern und goldenen Tempeln; dort leben Hermes, Hera und Athene,
  - die Himmelsschmiede des Hephaistos mit der Rüstung des Olymp,
  - die Gärten der Hesperiden, ein Urwald mit Riesenbäumen und dem Drachen Ladon,
  - die Sturminsel mit Argos Panoptes,
  - die Arena der Titanen mit Atlas.
- Dazu neue Gegner (Wächter des Olymp, Sturmgeister, Phönixe, Titanenwächter) und 12 goldene Äpfel. Im Wolkenmeer kann man schwimmen und klettert am Inselrand von selbst wieder hinauf.

## Live-Events: Die Legende von Hellas (8 Teile)
Eine zusammenhängende Geschichte in 8 Live-Events. Ein Admin wählt im Admin-Menü (P) **welches Event** und **Tag und Uhrzeit** – dann startet es für alle Spieler gleichzeitig (30 Minuten). Der Ort ist rot auf Karte und Minikarte markiert. Jedes Event hat Zwischensequenzen, einen Teil zum Selberspielen, eine Überraschung, die zum nächsten Event führt, und **eine einzigartige Rüstung und Waffe**, die es nur dort gibt. Admins können jedes Event mit „▶ Ausgewähltes Event jetzt testen“ allein ausprobieren und bekommen alle Event-Belohnungen direkt.
1. **Die Ankunft der 3000** – siehe unten (Rüstung des Draukon-Bezwingers, Zeichenklinge des Siegers).
2. **Der Riss im Himmel** – Über Athen öffnet sich ein goldener Riss, Blitze schlagen ein, Schattenwesen kommen hindurch. Aktiviere die vier Schutzsteine der Athene. Am Ende flüstert eine Stimme – und das Meer zieht sich zurück. *Rüstung des Himmelswächters, Rissspeer des Himmels.*
3. **Poseidons Zorn** – Das Meer weicht zurück, eine Riesenwelle türmt sich auf, Poseidon erhebt sich. Rette dich in 50 Sekunden auf die Akropolis. Am Ende rast ein roter Stern heran. *Schuppenrüstung der Tiefe, Dreizack der Flut.*
4. **Der Fall der Sterne** – Feuerbälle regnen auf Theben, ein Meteorit reißt einen uralten Tempel aus der Erde. Kämpf dich durch zum Krater und besiege den Wächter des Sterns. Im Tempel öffnen sich glühende Augen. *Sternenstahl-Rüstung, Meteoritenhammer.*
5. **Die Rückkehr der Monster** – Der Riesenzyklop Brontes marschiert über die Hügel auf Athen zu, begleitet von Monstern. Besiege ihn. Dann donnert Zeus: »GENUG!« *Zyklopenpanzer, Keule des Brontes.*
6. **Zeus’ Urteil** – Zeus erscheint riesig über dem Olymp. Überlebe 60 Sekunden seinen Blitzhagel. Am Horizont marschiert eine dunkle Armee. *Gewitterrüstung, Blitzklinge des Urteils.*
7. **Der Krieg um den Olymp** – Zeus, Athene und die Heere von Athen und Sparta gegen die dunkle Armee. Besiege 6 dunkle Champions. Dann stürzt Zeus, und Erebos stiehlt das goldene Symbol. *Rüstung der Götterwacht, Schwert des Olymp-Verteidigers.*
8. **Das Ende der Götter** – Erebos, der Schattenkönig, kehrt mit dem Symbol zurück. Endkampf mit ganz Griechenland – am Ende faltest du die Hände, das Symbol leuchtet wieder golden und Zeus erhebt sich. *Rüstung des Schicksals, Klinge des Schicksals (100 Schaden – die stärkste Waffe).*

## Live-Event 1: Die Invasion
Ein Admin legt im Admin-Menü (P) **Tag und Uhrzeit** fest – dann startet das Event für alle Spieler gleichzeitig und läuft 30 Minuten. 15 Minuten vorher kommt eine Ankündigung, während des Events ist das Schlachtfeld nördlich des Olymp rot auf Karte und Minikarte markiert.
- **Zwischensequenz 1:** Eine Flotte landet in der Bucht von Pierien, 3000 Krieger des Königs Draukon gehen an Land.
- **Zwischensequenz 2:** Die Heere von Troja, Athen und Sparta (je 600 Mann) eilen herbei. Hermes schenkt dir maximale Schnelligkeit.
- **Selbst spielen:** Du stürmst mit deinem Heer auf den Feind zu – der Feind rennt dir entgegen.
- **Zwischensequenz 3:** Die Heere prallen aufeinander, du kämpfst im Zweikampf gegen den König – beim letzten Schlag faltest du die Hände, ein goldenes Zeichen erscheint am Himmel und das feindliche Heer fällt. Belohnung: 5000 Drachmen und – nur hier zu bekommen – die **Rüstung des Draukon-Bezwingers** (schwarz-gold, −56 % Schaden, +220 Leben) und die **Zeichenklinge des Siegers** (93 Schaden, schnell, mit dem goldenen Zeichen als Parierstange). Admins bekommen beides direkt.
- Admins können das Event jederzeit mit „▶ Event jetzt testen“ nur für sich starten (zählt nicht als echtes Event) und ein laufendes Event abbrechen.

## Admin
Das Admin-Menü (P) hat Themen-Reiter: **🧍 Ich** (Fliegen, Unsterblich, Geld), **👹 Kreaturen** (alle 45 Kreaturen vom Wolf bis zu Kronos – Anzahl 1–100 wählen und rund um dich spawnen, alle wieder entfernen; gespawnte Bosse geben keine einzigartige Beute), **⚔ Events** (Termin planen, jedes der 8 Events einzeln testen oder hinreisen, laufendes Event abbrechen), **🌍 Orte** (Teleport zur Schattengilde und zu wichtigen Orten) und **👥 Spieler** (Lobby, bannen, Admins ernennen und Admin-Rechte wegnehmen – außer beim Hauptadmin –, Spielern Geld geben: online kommt es sofort an, offline wird es in den Cloud-Spielstand gebucht, alle Konten).

- Im Admin-Menü (⚙ oder P) gibt es neben Fliegen, Geld und Bann-Liste jetzt auch **Unsterblich**: Du nimmst keinen Schaden mehr.

## Steuerung

| Taste | Aktion |
|---|---|
| W A S D | Laufen |
| Maus | Kamera (Mausrad: Zoom) |
| Shift | Sprinten |
| Leertaste | Springen / Schwimmen |
| Linke Maustaste | Angreifen |
| Rechte Maustaste | Blocken |
| E | Sprechen / Interagieren / Truhe öffnen |
| R | Pferd rufen / absteigen |
| F | Ambrosia trinken |
| Q | Blitz des Zeus (nach dem Segen) |
| B | Eigenes Schiff rufen / anlegen |
| T | Pegasus (Leertaste: steigen, C: sinken) |
| G | Haupt der Medusa |
| M | Weltkarte & Rangliste |
| Enter | Chat (online) |
| X | Waffe wechseln (Schwert, Bogen, Keraunos) |
| V | Blitz werfen (Keraunos) |
| U | Blitzadler |
| J | Sirene |
| K | Kentaur |
| I | Heldenmenü |
| Esc | Gespräch schließen |
| P | Admin-Menü (nur Admins) |
| 1–9 | Antwort wählen |
