# WeMapp

WeMapp est une application web destinée à préparer et organiser des voyages sur une carte interactive. Elle permet d’enregistrer des lieux, des activités, des photos et des itinéraires, puis de les retrouver sur ordinateur ou de les sauvegarder dans un fichier JSON.

## Fonctionnalités

- Rechercher des villes, villages, parcs et autres lieux avec OpenStreetMap/Nominatim.
- Ajouter des lieux sur la carte et les organiser par types avec une couleur personnalisée.
- Consulter la carte ou une vue satellite.
- Ajouter à chaque lieu :
  - un résumé et des notes ;
  - des photos, avec une photo de couverture ;
  - une liste d’activités, leur durée, leur prix et leur état d’avancement.
- Créer des trajets entre deux lieux.
- Choisir un moyen de transport et comparer plusieurs options pour un même trajet.
- Calculer les itinéraires routiers en voiture, à vélo ou à pied grâce à OSRM.
- Exporter toutes les données, y compris les photos, dans un fichier JSON.
- Importer un export en fusionnant les données ou en remplaçant les données actuelles.

## Technologies

- React 19
- TypeScript
- Vite
- MapLibre GL
- Dexie / IndexedDB
- Zustand
- Vitest
- OpenStreetMap, Nominatim et OSRM

## Prérequis

- Node.js 20.19+ ou une version LTS plus récente compatible avec Vite
- npm

Vérifiez les versions installées :

```powershell
node --version
npm --version
```

## Installation

Depuis PowerShell, à la racine du projet :

```powershell
npm ci
```

Cette commande installe exactement les dépendances décrites dans `package-lock.json`.

## Lancer l’application

```powershell
npm run dev
```

Ouvrez ensuite l’adresse affichée dans le terminal, généralement `http://localhost:5173`.

Le serveur Vite reste actif tant que cette commande est en cours d’exécution.

## Compiler pour la production

```powershell
npm run build
```

Les fichiers prêts à être déployés sont générés dans le dossier `dist/`.

Pour tester localement cette version compilée :

```powershell
npm run preview
```

## Vérifier le projet

```powershell
npm run lint
npm test
npm run build
```

## Utilisation

### Ajouter un lieu

1. Saisissez une ville, un village, un parc ou une adresse dans la barre de recherche.
2. Validez avec Entrée.
3. Cliquez sur un résultat pour le placer sur la carte, ou sur **Ajouter** pour l’enregistrer.

Les nouveaux lieux utilisent le premier type disponible dans la liste. Le type peut ensuite être modifié depuis la fiche du lieu.

### Gérer les types

Cliquez sur **Types** dans la barre supérieure pour :

- changer le nom d’un type ;
- modifier sa couleur ;
- ajouter un nouveau type ;
- supprimer un type ;
- déplacer automatiquement les lieux associés vers un autre type lorsqu’une suppression est confirmée.

### Consulter et compléter un lieu

Cliquez sur un point de la carte ou sur une carte de lieu pour ouvrir sa fiche. Vous pouvez y renseigner :

- le nom ;
- le type ;
- le résumé ;
- les notes ;
- les photos ;
- les activités ;
- les trajets liés au lieu.

Les photos peuvent être sélectionnées depuis l’explorateur de fichiers, déposées dans la zone prévue ou collées avec `Ctrl+V` dans Windows.

### Tracer un trajet

1. Cliquez sur **Tracer un trajet**, ou sur **Trajet depuis ici** dans la fiche d’un lieu.
2. Sélectionnez le lieu de départ.
3. Sélectionnez ensuite le lieu d’arrivée.
4. Ajoutez un moyen de transport dans le panneau du trajet.

Pour les modes voiture, vélo et marche, WeMapp peut calculer la distance, la durée et le tracé routier. Pour les autres modes, seule une ligne en arc est affichée.

Vous pouvez ajouter plusieurs options au même trajet, puis renseigner leur durée, leur prix, leur devise et des notes.

### Basculer entre les fonds de carte

Utilisez les boutons **Carte** et **Satellite** dans la barre supérieure.

### Sauvegarder et transférer les données

Cliquez sur **Données** puis sur **Exporter** pour télécharger un fichier `wemapp-AAAA-MM-JJ.json` contenant :

- les types ;
- les lieux ;
- les trajets ;
- les photos ;
- les activités et les notes.

Pour restaurer ou transférer des données :

1. Ouvrez **Données**.
2. Cliquez sur **Importer un fichier…**.
3. Sélectionnez un export WeMapp.
4. Choisissez :
   - **Fusionner avec mes données** pour ajouter le contenu à la base actuelle ;
   - **Tout remplacer** pour effacer les données actuelles avant l’import.

## Stockage des données

Les données sont enregistrées localement dans le navigateur avec IndexedDB. Elles ne sont pas envoyées automatiquement vers un serveur WeMapp.

Attention :

- les données peuvent être perdues si le stockage du navigateur est effacé ;
- les données ne sont pas synchronisées automatiquement entre plusieurs navigateurs ou plusieurs ordinateurs ;
- exportez régulièrement les données pour conserver une sauvegarde.

## Services externes

Une connexion Internet est nécessaire pour :

- charger les fonds de carte ;
- rechercher des lieux avec Nominatim ;
- calculer certains itinéraires routiers avec OSRM.

Les données déjà utilisées peuvent toutefois être consultées localement tant que l’application reste ouverte et que les ressources nécessaires sont disponibles.

## Déploiement

Après `npm run build`, déployez le contenu du dossier `dist/` sur un serveur web statique ou un hébergement compatible SPA.

Comme cette application utilise le routage côté navigateur uniquement indirectement et ne requiert pas de serveur applicatif personnalisé, un hébergement statique suffit.
