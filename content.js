/* Cantera · contenido del recorrido de Santo Domingo de Guzmán (Oaxaca)
   Fechas: Wikipedia ES/EN (Templo de Santo Domingo de Guzmán), UNESCO (1987).
   Cada escena: años, título, subtítulo y narración en 6 idiomas. */
window.CANTERA = {
  langs: {
    es: { name: "Español",   bcp: "es-MX" },
    en: { name: "English",   bcp: "en-US" },
    fr: { name: "Français",  bcp: "fr-FR" },
    de: { name: "Deutsch",   bcp: "de-DE" },
    it: { name: "Italiano",  bcp: "it-IT" },
    pt: { name: "Português", bcp: "pt-BR" }
  },

  ui: {
    eyebrow:   { es: "Oaxaca · Realidad aumentada", en: "Oaxaca · Augmented reality", fr: "Oaxaca · Réalité augmentée", de: "Oaxaca · Augmented Reality", it: "Oaxaca · Realtà aumentata", pt: "Oaxaca · Realidade aumentada" },
    pillar:    { es: "Pilar SD-01 · Andador Macedonio Alcalá", en: "Pillar SD-01 · Macedonio Alcalá walkway", fr: "Pilier SD-01 · Rue piétonne Macedonio Alcalá", de: "Säule SD-01 · Fußgängerzone Macedonio Alcalá", it: "Pilastro SD-01 · Via pedonale Macedonio Alcalá", pt: "Pilar SD-01 · Calçadão Macedonio Alcalá" },
    place:     { es: "Templo de Santo Domingo de Guzmán", en: "Church of Santo Domingo de Guzmán", fr: "Église de Santo Domingo de Guzmán", de: "Kirche Santo Domingo de Guzmán", it: "Chiesa di Santo Domingo de Guzmán", pt: "Igreja de Santo Domingo de Guzmán" },
    tagline:   { es: "Mira cómo se levantó, piedra por piedra, frente a ti.", en: "Watch it rise, stone by stone, right in front of you.", fr: "Regardez-la s'élever, pierre après pierre, devant vous.", de: "Sehen Sie, wie sie Stein für Stein vor Ihnen entsteht.", it: "Guardala innalzarsi, pietra dopo pietra, davanti a te.", pt: "Veja-a erguer-se, pedra por pedra, à sua frente." },
    meta:      { es: "8 escenas · 3 min · 6 idiomas", en: "8 scenes · 3 min · 6 languages", fr: "8 scènes · 3 min · 6 langues", de: "8 Szenen · 3 Min. · 6 Sprachen", it: "8 scene · 3 min · 6 lingue", pt: "8 cenas · 3 min · 6 idiomas" },
    start:     { es: "Comenzar con cámara", en: "Start with camera", fr: "Commencer avec la caméra", de: "Mit Kamera starten", it: "Inizia con la fotocamera", pt: "Começar com a câmera" },
    demo:      { es: "Ver demo sin cámara", en: "Watch demo without camera", fr: "Voir la démo sans caméra", de: "Demo ohne Kamera ansehen", it: "Guarda la demo senza fotocamera", pt: "Ver demo sem câmera" },
    phones:    { es: "Usa audífonos para escuchar la narración.", en: "Use headphones to hear the narration.", fr: "Utilisez des écouteurs pour la narration.", de: "Kopfhörer für die Erzählung empfohlen.", it: "Usa le cuffie per ascoltare la narrazione.", pt: "Use fones para ouvir a narração." },
    alignTitle:{ es: "Enfoca la iglesia de Santo Domingo", en: "Point at the church of Santo Domingo", fr: "Visez l'église de Santo Domingo", de: "Richten Sie die Kamera auf die Kirche", it: "Inquadra la chiesa di Santo Domingo", pt: "Aponte para a igreja de Santo Domingo" },
    alignHint: { es: "Haz coincidir la silueta dorada con la fachada real. Arrastra para moverla y pellizca para ajustar el tamaño.", en: "Match the golden outline with the real facade. Drag to move it, pinch to resize.", fr: "Faites coïncider la silhouette dorée avec la vraie façade. Glissez pour la déplacer, pincez pour la redimensionner.", de: "Bringen Sie die goldene Kontur mit der echten Fassade zur Deckung. Ziehen zum Verschieben, Zwei-Finger-Geste für die Größe.", it: "Fai coincidere la sagoma dorata con la facciata reale. Trascina per spostarla, pizzica per ridimensionarla.", pt: "Alinhe a silhueta dourada com a fachada real. Arraste para mover e faça pinça para ajustar o tamanho." },
    demoHint:  { es: "Modo demo: la foto simula lo que ve tu cámara en el atrio.", en: "Demo mode: the photo stands in for your camera view from the plaza.", fr: "Mode démo : la photo simule la vue de votre caméra depuis la place.", de: "Demo-Modus: Das Foto ersetzt den Kamerablick vom Platz.", it: "Modalità demo: la foto simula la vista della fotocamera dalla piazza.", pt: "Modo demo: a foto simula a visão da sua câmera na praça." },
    lock:      { es: "Fijar y comenzar", en: "Lock and start", fr: "Fixer et commencer", de: "Fixieren und starten", it: "Fissa e inizia", pt: "Fixar e começar" },
    reset:     { es: "Restablecer", en: "Reset", fr: "Réinitialiser", de: "Zurücksetzen", it: "Ripristina", pt: "Redefinir" },
    camError:  { es: "No pudimos abrir la cámara. Revisa los permisos del navegador o usa la demo.", en: "We couldn't open the camera. Check your browser permissions or use the demo.", fr: "Impossible d'ouvrir la caméra. Vérifiez les autorisations ou utilisez la démo.", de: "Die Kamera ließ sich nicht öffnen. Prüfen Sie die Berechtigungen oder nutzen Sie die Demo.", it: "Impossibile aprire la fotocamera. Controlla i permessi o usa la demo.", pt: "Não foi possível abrir a câmera. Verifique as permissões ou use a demo." },
    noGyro:    { es: "Sin giroscopio: el modelo queda fijo en la pantalla.", en: "No gyroscope: the model stays fixed on screen.", fr: "Pas de gyroscope : le modèle reste fixe à l'écran.", de: "Kein Gyroskop: Das Modell bleibt fest auf dem Bildschirm.", it: "Nessun giroscopio: il modello resta fisso sullo schermo.", pt: "Sem giroscópio: o modelo fica fixo na tela." },
    tracking:  { es: "Anclado a la iglesia", en: "Anchored to the church", fr: "Ancré à l'église", de: "An der Kirche verankert", it: "Ancorato alla chiesa", pt: "Ancorado à igreja" },
    year:      { es: "Año", en: "Year", fr: "Année", de: "Jahr", it: "Anno", pt: "Ano" },
    today:     { es: "Hoy", en: "Today", fr: "Aujourd'hui", de: "Heute", it: "Oggi", pt: "Hoje" },
    endTitle:  { es: "Fin del recorrido", en: "End of the tour", fr: "Fin de la visite", de: "Ende des Rundgangs", it: "Fine del percorso", pt: "Fim do percurso" },
    endText:   { es: "Casi cinco siglos en tres minutos. Ahora entra: la Capilla del Rosario está a la derecha de la nave.", en: "Nearly five centuries in three minutes. Now step inside: the Rosary Chapel is to the right of the nave.", fr: "Près de cinq siècles en trois minutes. Entrez : la chapelle du Rosaire est à droite de la nef.", de: "Fast fünf Jahrhunderte in drei Minuten. Gehen Sie hinein: Die Rosenkranzkapelle liegt rechts vom Schiff.", it: "Quasi cinque secoli in tre minuti. Ora entra: la Cappella del Rosario è a destra della navata.", pt: "Quase cinco séculos em três minutos. Agora entre: a Capela do Rosário fica à direita da nave." },
    nextStops: { es: "Próximos pilares: Catedral · Teatro Macedonio Alcalá · Jardín Etnobotánico", en: "Next pillars: Cathedral · Macedonio Alcalá Theater · Ethnobotanical Garden", fr: "Prochains piliers : Cathédrale · Théâtre Macedonio Alcalá · Jardin ethnobotanique", de: "Nächste Säulen: Kathedrale · Teatro Macedonio Alcalá · Ethnobotanischer Garten", it: "Prossimi pilastri: Cattedrale · Teatro Macedonio Alcalá · Giardino etnobotanico", pt: "Próximos pilares: Catedral · Teatro Macedonio Alcalá · Jardim Etnobotânico" },
    replay:    { es: "Repetir", en: "Replay", fr: "Revoir", de: "Wiederholen", it: "Ripeti", pt: "Repetir" },
    exit:      { es: "Salir", en: "Exit", fr: "Quitter", de: "Beenden", it: "Esci", pt: "Sair" },
    lang:      { es: "Idioma de la narración", en: "Narration language", fr: "Langue de la narration", de: "Sprache der Erzählung", it: "Lingua della narrazione", pt: "Idioma da narração" },
    close:     { es: "Cerrar", en: "Close", fr: "Fermer", de: "Schließen", it: "Chiudi", pt: "Fechar" },
    demoChip:  { es: "Demo · foto en lugar de cámara", en: "Demo · photo instead of camera", fr: "Démo · photo au lieu de la caméra", de: "Demo · Foto statt Kamera", it: "Demo · foto al posto della fotocamera", pt: "Demo · foto no lugar da câmera" },
    credit:    { es: "Foto: Alonzonoriegamx, CC BY-SA 4.0", en: "Photo: Alonzonoriegamx, CC BY-SA 4.0", fr: "Photo : Alonzonoriegamx, CC BY-SA 4.0", de: "Foto: Alonzonoriegamx, CC BY-SA 4.0", it: "Foto: Alonzonoriegamx, CC BY-SA 4.0", pt: "Foto: Alonzonoriegamx, CC BY-SA 4.0" }
  },

  scenes: [
    {
      id: "huaxyacac", y0: 1486, y1: 1528,
      title: { es: "Huaxyácac", en: "Huaxyácac", fr: "Huaxyácac", de: "Huaxyácac", it: "Huaxyácac", pt: "Huaxyácac" },
      sub:   { es: "Antes de la iglesia", en: "Before the church", fr: "Avant l'église", de: "Vor der Kirche", it: "Prima della chiesa", pt: "Antes da igreja" },
      text: {
        es: "Antes de la iglesia, este lugar formaba parte de Huaxyácac, que en náhuatl significa «en la punta de los guajes». Era un valle de pueblos zapotecos y mixtecos, y desde 1486 hubo aquí una guarnición mexica. Imagina este terreno cubierto de árboles de guaje.",
        en: "Before the church, this place was part of Huaxyácac, a Nahuatl name meaning “at the tip of the guaje trees.” It was a valley of Zapotec and Mixtec peoples, and from 1486 an Aztec garrison stood here. Picture this ground covered with guaje trees.",
        fr: "Avant l'église, ce lieu faisait partie de Huaxyácac, un nom nahuatl qui signifie « à la pointe des guajes ». C'était une vallée de peuples zapotèques et mixtèques, et dès 1486 une garnison aztèque s'y installa. Imaginez ce terrain couvert d'arbres guaje.",
        de: "Vor der Kirche gehörte dieser Ort zu Huaxyácac, einem Nahuatl-Namen, der „an der Spitze der Guaje-Bäume“ bedeutet. Es war ein Tal zapotekischer und mixtekischer Völker, und ab 1486 lag hier eine aztekische Garnison. Stellen Sie sich diesen Boden voller Guaje-Bäume vor.",
        it: "Prima della chiesa, questo luogo faceva parte di Huaxyácac, nome nahuatl che significa «sulla punta dei guaje». Era una valle di popoli zapotechi e mixtechi, e dal 1486 vi sorgeva una guarnigione azteca. Immagina questo terreno coperto di alberi di guaje.",
        pt: "Antes da igreja, este lugar fazia parte de Huaxyácac, nome náuatle que significa “na ponta dos guajes”. Era um vale de povos zapotecas e mixtecas, e desde 1486 havia aqui uma guarnição asteca. Imagine este terreno coberto de árvores de guaje."
      }
    },
    {
      id: "traza", y0: 1528, y1: 1551,
      title: { es: "La traza", en: "The layout", fr: "Le tracé", de: "Der Grundriss", it: "Il tracciato", pt: "O traçado" },
      sub:   { es: "Llegan los dominicos", en: "The Dominicans arrive", fr: "Arrivée des dominicains", de: "Die Dominikaner kommen", it: "Arrivano i domenicani", pt: "Chegam os dominicanos" },
      text: {
        es: "A finales de 1528 llegan los primeros frailes dominicos a la nueva villa de Antequera. En 1551, el cabildo les concede este terreno para su convento, con una condición: terminarlo en veinte años. Sobre el suelo se marca la traza del futuro templo.",
        en: "In late 1528 the first Dominican friars arrive in the new town of Antequera. In 1551 the town council grants them this land for their convent, on one condition: finish it within twenty years. The outline of the future church is marked on the ground.",
        fr: "Fin 1528, les premiers frères dominicains arrivent dans la nouvelle ville d'Antequera. En 1551, le conseil municipal leur cède ce terrain pour leur couvent, à une condition : le terminer en vingt ans. Le tracé de la future église est marqué au sol.",
        de: "Ende 1528 kommen die ersten Dominikanermönche in die neue Stadt Antequera. 1551 überlässt ihnen der Stadtrat dieses Grundstück für ihr Kloster, unter einer Bedingung: Es muss in zwanzig Jahren fertig sein. Auf dem Boden wird der Grundriss der künftigen Kirche markiert.",
        it: "Alla fine del 1528 arrivano i primi frati domenicani nella nuova città di Antequera. Nel 1551 il consiglio cittadino concede loro questo terreno per il convento, a una condizione: finirlo in vent'anni. Sul terreno viene tracciata la pianta della futura chiesa.",
        pt: "No fim de 1528 chegam os primeiros frades dominicanos à nova vila de Antequera. Em 1551 o conselho da cidade lhes concede este terreno para o convento, com uma condição: terminá-lo em vinte anos. No chão é marcado o traçado da futura igreja."
      }
    },
    {
      id: "muros", y0: 1551, y1: 1603,
      title: { es: "Muro a muro", en: "Wall by wall", fr: "Mur après mur", de: "Mauer um Mauer", it: "Muro dopo muro", pt: "Parede a parede" },
      sub:   { es: "Una obra sin prisa", en: "A slow build", fr: "Un chantier sans hâte", de: "Ein langsamer Bau", it: "Un cantiere lento", pt: "Uma obra sem pressa" },
      text: {
        es: "La obra avanzó despacio, porque faltaba dinero. En 1572 el cabildo amplió el plazo treinta años más, a cambio de que los frailes ayudaran a pagar el agua potable de la ciudad. Los muros los levantaron canteros y albañiles indígenas, piedra por piedra.",
        en: "Work moved slowly, because money was short. In 1572 the council extended the deadline by thirty years, in exchange for the friars helping to pay for the city's drinking water. Indigenous stonemasons and builders raised these walls, stone by stone.",
        fr: "Le chantier avançait lentement, faute d'argent. En 1572, le conseil prolongea le délai de trente ans, en échange d'une aide des frères pour financer l'eau potable de la ville. Des tailleurs de pierre et maçons indigènes ont élevé ces murs, pierre après pierre.",
        de: "Der Bau kam nur langsam voran, denn es fehlte an Geld. 1572 verlängerte der Stadtrat die Frist um dreißig Jahre, dafür halfen die Mönche, das Trinkwasser der Stadt zu finanzieren. Indigene Steinmetze und Maurer errichteten diese Mauern, Stein für Stein.",
        it: "I lavori procedevano lentamente, perché mancavano i soldi. Nel 1572 il consiglio prorogò la scadenza di trent'anni, in cambio dell'aiuto dei frati per finanziare l'acqua potabile della città. Scalpellini e muratori indigeni alzarono questi muri, pietra dopo pietra.",
        pt: "A obra avançou devagar, porque faltava dinheiro. Em 1572 o conselho estendeu o prazo por mais trinta anos, em troca de os frades ajudarem a pagar a água potável da cidade. Canteiros e pedreiros indígenas ergueram estas paredes, pedra por pedra."
      }
    },
    {
      id: "sismos", y0: 1603, y1: 1608,
      title: { es: "La tierra tiembla", en: "The earth shakes", fr: "La terre tremble", de: "Die Erde bebt", it: "La terra trema", pt: "A terra treme" },
      sub:   { es: "Sismos y una inauguración", en: "Earthquakes and an opening", fr: "Séismes et inauguration", de: "Beben und eine Einweihung", it: "Terremoti e un'inaugurazione", pt: "Terremotos e uma inauguração" },
      text: {
        es: "En 1603 y 1604, dos terremotos destruyen el convento de San Pablo. La urgencia acelera la obra aquí: muros gruesos y torres robustas, pensados para una tierra que tiembla. En 1608 el convento se inaugura, aunque todavía sin terminar.",
        en: "In 1603 and 1604, two earthquakes destroy the convent of San Pablo. The urgency speeds up the work here: thick walls and sturdy towers, built for a land that shakes. In 1608 the convent is inaugurated, though still unfinished.",
        fr: "En 1603 et 1604, deux tremblements de terre détruisent le couvent de San Pablo. L'urgence accélère le chantier ici : des murs épais et des tours robustes, pensés pour une terre qui tremble. En 1608, le couvent est inauguré, bien qu'encore inachevé.",
        de: "1603 und 1604 zerstören zwei Erdbeben das Kloster San Pablo. Die Dringlichkeit beschleunigt den Bau hier: dicke Mauern und kräftige Türme, gedacht für ein Land, das bebt. 1608 wird das Kloster eingeweiht, obwohl es noch nicht fertig ist.",
        it: "Nel 1603 e nel 1604 due terremoti distruggono il convento di San Pablo. L'urgenza accelera i lavori qui: muri spessi e torri robuste, pensati per una terra che trema. Nel 1608 il convento viene inaugurato, anche se ancora incompiuto.",
        pt: "Em 1603 e 1604, dois terremotos destroem o convento de San Pablo. A urgência acelera a obra aqui: paredes grossas e torres robustas, pensadas para uma terra que treme. Em 1608 o convento é inaugurado, ainda inacabado."
      }
    },
    {
      id: "fachada", y0: 1608, y1: 1666,
      title: { es: "Fachada y torres", en: "Facade and towers", fr: "Façade et tours", de: "Fassade und Türme", it: "Facciata e torri", pt: "Fachada e torres" },
      sub:   { es: "El templo se corona", en: "The church is crowned", fr: "L'église se couronne", de: "Die Kirche wird gekrönt", it: "La chiesa si corona", pt: "A igreja é coroada" },
      text: {
        es: "Durante el siglo diecisiete se labra la portada de cantera, en tres cuerpos y un remate. En lo alto, Santo Domingo y San Hipólito sostienen el templo. Suben las torres y sus cúpulas de azulejo. En 1623 el convento ya es universidad, y en 1666 la obra se da por terminada.",
        en: "Through the seventeenth century the stone facade is carved, in three tiers and a crown. At the top, Saint Dominic and Saint Hippolytus hold up the church. The towers rise with their tiled domes. By 1623 the convent is a university, and in 1666 the work is declared complete.",
        fr: "Au dix-septième siècle, on sculpte la façade de pierre, en trois niveaux et un couronnement. Tout en haut, saint Dominique et saint Hippolyte soutiennent l'église. Les tours s'élèvent avec leurs coupoles d'azulejos. En 1623, le couvent devient université, et en 1666 l'œuvre est achevée.",
        de: "Im siebzehnten Jahrhundert wird die steinerne Fassade gemeißelt, in drei Geschossen mit einem Aufsatz. Ganz oben halten der heilige Dominikus und der heilige Hippolyt die Kirche. Die Türme wachsen mit ihren gekachelten Kuppeln. 1623 ist das Kloster bereits Universität, 1666 gilt der Bau als vollendet.",
        it: "Nel Seicento si scolpisce la facciata in pietra, in tre ordini e un coronamento. In alto, san Domenico e sant'Ippolito sorreggono la chiesa. Si innalzano le torri con le cupole di azulejos. Nel 1623 il convento è già università, e nel 1666 l'opera è conclusa.",
        pt: "Ao longo do século dezessete esculpe-se a fachada de pedra, em três corpos e um remate. No alto, São Domingos e Santo Hipólito sustentam a igreja. As torres sobem com suas cúpulas de azulejo. Em 1623 o convento já é universidade, e em 1666 a obra é concluída."
      }
    },
    {
      id: "rosario", y0: 1724, y1: 1731,
      title: { es: "Capilla del Rosario", en: "Rosary Chapel", fr: "Chapelle du Rosaire", de: "Rosenkranzkapelle", it: "Cappella del Rosario", pt: "Capela do Rosário" },
      sub:   { es: "El barroco de oro", en: "Baroque in gold", fr: "Le baroque doré", de: "Barock in Gold", it: "Il barocco d'oro", pt: "O barroco de ouro" },
      text: {
        es: "En 1724 comienza la Capilla del Rosario, a la derecha de la nave. Su interior se cubre de yesería y hoja de oro, uno de los ejemplos más ricos del barroco novohispano. Fue la última gran obra del conjunto.",
        en: "In 1724 work begins on the Rosary Chapel, to the right of the nave. Its interior is covered in carved plaster and gold leaf, one of the richest examples of New Spain's Baroque. It was the last great addition to the complex.",
        fr: "En 1724 commence la chapelle du Rosaire, à droite de la nef. Son intérieur se couvre de stucs et de feuille d'or : l'un des exemples les plus riches du baroque de la Nouvelle-Espagne. Ce fut le dernier grand ajout de l'ensemble.",
        de: "1724 beginnt der Bau der Rosenkranzkapelle, rechts vom Kirchenschiff. Ihr Inneres wird mit Stuck und Blattgold überzogen, eines der prächtigsten Beispiele des neuspanischen Barocks. Es war der letzte große Anbau der Anlage.",
        it: "Nel 1724 inizia la Cappella del Rosario, a destra della navata. Il suo interno si copre di stucchi e foglia d'oro: uno degli esempi più ricchi del barocco della Nuova Spagna. Fu l'ultima grande aggiunta del complesso.",
        pt: "Em 1724 começa a Capela do Rosário, à direita da nave. Seu interior é coberto de estuque e folha de ouro, um dos exemplos mais ricos do barroco da Nova Espanha. Foi a última grande obra do conjunto."
      }
    },
    {
      id: "cuartel", y0: 1812, y1: 1902,
      title: { es: "Cuartel", en: "Barracks", fr: "Caserne", de: "Kaserne", it: "Caserma", pt: "Quartel" },
      sub:   { es: "Un siglo de guerras", en: "A century of war", fr: "Un siècle de guerres", de: "Ein Jahrhundert der Kriege", it: "Un secolo di guerre", pt: "Um século de guerras" },
      text: {
        es: "El siglo diecinueve trae la guerra. Desde 1812, tropas realistas e insurgentes ocupan el templo y el convento. Con las Leyes de Reforma, en 1859, pasan al ejército, que los usa como cuartel y caballeriza; en 1866 se suspende el culto. En 1902, Porfirio Díaz los devuelve a la Iglesia.",
        en: "The nineteenth century brings war. From 1812, royalist and insurgent troops occupy the church and convent. Under the Reform Laws of 1859 they pass to the army, which uses them as barracks and stables; in 1866 worship is suspended. In 1902, Porfirio Díaz returns them to the Church.",
        fr: "Le dix-neuvième siècle apporte la guerre. Dès 1812, troupes royalistes et insurgées occupent l'église et le couvent. Avec les lois de Réforme de 1859, ils passent à l'armée, qui en fait une caserne et une écurie ; en 1866 le culte est suspendu. En 1902, Porfirio Díaz les rend à l'Église.",
        de: "Das neunzehnte Jahrhundert bringt Krieg. Ab 1812 besetzen royalistische und aufständische Truppen Kirche und Kloster. Mit den Reformgesetzen von 1859 gehen sie an die Armee, die sie als Kaserne und Pferdestall nutzt; 1866 wird der Gottesdienst eingestellt. 1902 gibt Porfirio Díaz sie der Kirche zurück.",
        it: "L'Ottocento porta la guerra. Dal 1812 truppe realiste e insorte occupano la chiesa e il convento. Con le Leggi di Riforma del 1859 passano all'esercito, che li usa come caserma e stalla; nel 1866 il culto viene sospeso. Nel 1902 Porfirio Díaz li restituisce alla Chiesa.",
        pt: "O século dezenove traz a guerra. Desde 1812, tropas realistas e insurgentes ocupam a igreja e o convento. Com as Leis de Reforma de 1859, passam ao exército, que os usa como quartel e estábulo; em 1866 o culto é suspenso. Em 1902, Porfirio Díaz os devolve à Igreja."
      }
    },
    {
      id: "hoy", y0: 1938, y1: 0,
      title: { es: "Hoy", en: "Today", fr: "Aujourd'hui", de: "Heute", it: "Oggi", pt: "Hoje" },
      sub:   { es: "Patrimonio vivo", en: "Living heritage", fr: "Patrimoine vivant", de: "Lebendiges Erbe", it: "Patrimonio vivo", pt: "Patrimônio vivo" },
      text: {
        es: "En 1938 regresan los dominicos y empieza el rescate. En 1987, el centro histórico de Oaxaca es declarado Patrimonio de la Humanidad. Hoy el antiguo convento es el Museo de las Culturas de Oaxaca, con el tesoro de la Tumba 7 de Monte Albán. Lo que tienes enfrente es real: casi cinco siglos de historia.",
        en: "In 1938 the Dominicans return and the restoration begins. In 1987 Oaxaca's historic center is declared a World Heritage Site. Today the former convent is the Museum of the Cultures of Oaxaca, home to the treasure of Tomb 7 at Monte Albán. What stands before you is real: nearly five centuries of history.",
        fr: "En 1938, les dominicains reviennent et la restauration commence. En 1987, le centre historique d'Oaxaca est inscrit au patrimoine mondial. Aujourd'hui, l'ancien couvent abrite le Musée des Cultures d'Oaxaca et le trésor de la Tombe 7 de Monte Albán. Ce que vous voyez est réel : près de cinq siècles d'histoire.",
        de: "1938 kehren die Dominikaner zurück, und die Restaurierung beginnt. 1987 wird die Altstadt von Oaxaca Weltkulturerbe. Heute beherbergt das ehemalige Kloster das Museum der Kulturen Oaxacas mit dem Schatz aus Grab 7 von Monte Albán. Was Sie vor sich sehen, ist echt: fast fünf Jahrhunderte Geschichte.",
        it: "Nel 1938 tornano i domenicani e inizia il restauro. Nel 1987 il centro storico di Oaxaca diventa Patrimonio dell'Umanità. Oggi l'antico convento ospita il Museo delle Culture di Oaxaca, con il tesoro della Tomba 7 di Monte Albán. Ciò che hai davanti è reale: quasi cinque secoli di storia.",
        pt: "Em 1938 os dominicanos voltam e começa a restauração. Em 1987 o centro histórico de Oaxaca é declarado Patrimônio da Humanidade. Hoje o antigo convento abriga o Museu das Culturas de Oaxaca, com o tesouro da Tumba 7 de Monte Albán. O que você vê à sua frente é real: quase cinco séculos de história."
      }
    }
  ],

  /* Puntos de interés anclados al modelo (coordenadas en metros) */
  pins: {
    remate: {
      at: [0, 21.4, 1.4],
      title: { es: "Santo Domingo y San Hipólito", en: "Saint Dominic and Saint Hippolytus", fr: "Saint Dominique et saint Hippolyte", de: "Dominikus und Hippolyt", it: "San Domenico e sant'Ippolito", pt: "São Domingos e Santo Hipólito" },
      text:  { es: "En el remate, los dos santos sostienen el templo mientras desciende sobre él el Espíritu Santo.", en: "In the crown, the two saints hold up the church as the Holy Spirit descends upon it.", fr: "Au sommet, les deux saints soutiennent l'église tandis que l'Esprit saint descend sur elle.", de: "Im Aufsatz halten die beiden Heiligen die Kirche, während der Heilige Geist auf sie herabkommt.", it: "Nel coronamento, i due santi sorreggono la chiesa mentre su di essa scende lo Spirito Santo.", pt: "No remate, os dois santos sustentam a igreja enquanto o Espírito Santo desce sobre ela." }
    },
    portada: {
      at: [0, 13.6, 1.4],
      title: { es: "Portada de cantera", en: "Stone facade", fr: "Façade de pierre", de: "Steinfassade", it: "Facciata in pietra", pt: "Fachada de cantaria" },
      text:  { es: "Tres cuerpos y un remate labrados en cantera, la piedra que da color a Oaxaca.", en: "Three tiers and a crown carved in cantera, the stone that gives Oaxaca its color.", fr: "Trois niveaux et un couronnement taillés dans la cantera, la pierre qui colore Oaxaca.", de: "Drei Geschosse und ein Aufsatz aus Cantera, dem Stein, der Oaxaca seine Farbe gibt.", it: "Tre ordini e un coronamento scolpiti nella cantera, la pietra che colora Oaxaca.", pt: "Três corpos e um remate esculpidos em cantera, a pedra que dá cor a Oaxaca." }
    },
    torres: {
      at: [9, 32.5, 0.8],
      title: { es: "Torres y cúpulas", en: "Towers and domes", fr: "Tours et coupoles", de: "Türme und Kuppeln", it: "Torri e cupole", pt: "Torres e cúpulas" },
      text:  { es: "Dos campanarios robustos rematados con cúpulas cubiertas de azulejo y linternillas.", en: "Two sturdy bell towers topped with tiled domes and small lanterns.", fr: "Deux clochers robustes coiffés de coupoles en azulejos et de lanternons.", de: "Zwei kräftige Glockentürme mit gekachelten Kuppeln und kleinen Laternen.", it: "Due robusti campanili coronati da cupole di azulejos e lanternini.", pt: "Dois campanários robustos com cúpulas de azulejo e lanternins." }
    },
    rosario: {
      at: [24, 19.2, -11],
      title: { es: "Capilla del Rosario · 1724", en: "Rosary Chapel · 1724", fr: "Chapelle du Rosaire · 1724", de: "Rosenkranzkapelle · 1724", it: "Cappella del Rosario · 1724", pt: "Capela do Rosário · 1724" },
      text:  { es: "Su cúpula se ve a la derecha. Por dentro, yesería dorada del barroco novohispano.", en: "Its dome is on the right. Inside: gilded plasterwork of New Spain's Baroque.", fr: "Sa coupole est à droite. À l'intérieur : stucs dorés du baroque novo-hispanique.", de: "Ihre Kuppel sieht man rechts. Innen: vergoldeter Stuck des neuspanischen Barocks.", it: "La sua cupola è a destra. Dentro: stucchi dorati del barocco novoispano.", pt: "Sua cúpula fica à direita. Por dentro: estuque dourado do barroco novo-hispano." }
    },
    museo: {
      at: [27, 6.8, 2.6],
      title: { es: "Museo de las Culturas", en: "Museum of Cultures", fr: "Musée des Cultures", de: "Museum der Kulturen", it: "Museo delle Culture", pt: "Museu das Culturas" },
      text:  { es: "El antiguo convento guarda el tesoro de la Tumba 7 de Monte Albán, hallado por Alfonso Caso.", en: "The former convent holds the treasure of Tomb 7 at Monte Albán, found by Alfonso Caso.", fr: "L'ancien couvent conserve le trésor de la Tombe 7 de Monte Albán, découvert par Alfonso Caso.", de: "Das ehemalige Kloster bewahrt den Schatz aus Grab 7 von Monte Albán, entdeckt von Alfonso Caso.", it: "L'antico convento custodisce il tesoro della Tomba 7 di Monte Albán, scoperto da Alfonso Caso.", pt: "O antigo convento guarda o tesouro da Tumba 7 de Monte Albán, achado por Alfonso Caso." }
    },
    jardin: {
      at: [-22, 15, -30],
      title: { es: "Jardín Etnobotánico", en: "Ethnobotanical Garden", fr: "Jardin ethnobotanique", de: "Ethnobotanischer Garten", it: "Giardino etnobotanico", pt: "Jardim Etnobotânico" },
      text:  { es: "Detrás de los muros del convento, plantas nativas de todo Oaxaca donde antes hubo cuartel.", en: "Behind the convent walls, native plants from all over Oaxaca where barracks once stood.", fr: "Derrière les murs du couvent, des plantes de tout l'Oaxaca, là où se trouvait la caserne.", de: "Hinter den Klostermauern: heimische Pflanzen aus ganz Oaxaca, wo einst die Kaserne war.", it: "Dietro le mura del convento, piante native di tutto Oaxaca dove un tempo c'era la caserma.", pt: "Atrás dos muros do convento, plantas nativas de todo Oaxaca onde antes houve quartel." }
    }
  },

  /* Qué puntos aparecen en cada escena */
  scenePins: { 4: ["portada", "remate", "torres"], 5: ["rosario"], 7: ["remate", "portada", "torres", "rosario", "museo"] }
};
