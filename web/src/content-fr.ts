// French learning content. Applied on top of the English localisation, so
// anything not translated here (currently tiers 2-6) stays in English.
import type { UiStateSnapshot } from "./types";

const TIER_FR: Record<number, string> = {
  1: "Niveau 1 · Fondations : ordinateur, réseaux et Web",
  2: "Niveau 2 · Linux, outils réseau, Git et Python",
  3: "Niveau 3 · Frontend moderne, terminal et lab 3D",
  4: "Niveau 4 · Rust, WASM, bases de données SQL et backend",
  5: "Niveau 5 · Cybersécurité intermédiaire à avancée",
  6: "Niveau 6 · Créateur de labs, exécuteur local et production",
};

interface ModFr {
  title: string;
  subtitle: string;
  analogy_md: string;
  hints: string[];
  quizzes: Record<string, { prompt: string; options: string[]; explanation: string }>;
  flags: Record<string, { title: string; description: string }>;
}

const MODULES_FR: Record<string, ModFr> = {
  "modul-0": {
    title: "Comment fonctionnent les ordinateurs et la mémoire",
    subtitle: "CPU, RAM, stockage, Stack vs Heap et noyau de l'OS — votre passerelle vers Rust et Docker.",
    analogy_md:
      "Imaginez un ordinateur comme une **cuisine professionnelle** : le **CPU** est le chef qui exécute les instructions, la **RAM** est le plan de travail en inox, très rapide (vidé quand le courant est coupé), et le **SSD NVMe / stockage** est la réserve qui conserve les fichiers durablement.\n\nLa RAM contient deux zones : la **Stack** (pile d'assiettes de taille fixe, ultra-rapide — LIFO) et le **Heap** (étagères flexibles pour les données dynamiques comme `String` ou `Vec`). Comprendre la différence entre Stack et Heap est la clé pour maîtriser l'**Ownership de Rust** et l'**isolation des conteneurs Linux / Docker** !",
    hints: [
      "Exécutez `uname -a`, `free -h` ou `lsblk` dans le terminal à droite pour inspecter le matériel de la machine virtuelle.",
      "Lisez `/etc/cpu_audit.txt` avec `cat /etc/cpu_audit.txt` ou examinez la mémoire avec `free -h` pour découvrir le flag du module 0.",
    ],
    quizzes: {
      "q0-1": {
        prompt: "Quel composant sert d'espace de travail temporaire rapide, effacé quand on coupe le courant ?",
        options: ["SSD NVMe", "RAM (mémoire vive)", "Bloc d'alimentation"],
        explanation: "La RAM est une mémoire de travail volatile : rapide pour les programmes actifs, effacée à la coupure du courant.",
      },
      "q0-2": {
        prompt: "Pourquoi est-il essentiel de comprendre Stack vs Heap avant d'apprendre Rust ?",
        options: [
          "Parce que Rust applique des règles d'Ownership à la compilation pour libérer le Heap en toute sécurité, sans Garbage Collector",
          "Parce que Rust fonctionne uniquement avec la mémoire Heap",
          "Parce que la mémoire Stack est stockée sur le disque dur",
        ],
        explanation: "L'Ownership de Rust garantit la sûreté mémoire du Heap dès la compilation, sans pauses de GC.",
      },
    },
    flags: {
      "flag-m0-mem": {
        title: "Inspecter le CPU et la mémoire d'un Linux virtuel",
        description: "Examinez l'architecture du CPU et la RAM dans le terminal du bac à sable (`free -h` / `uname -a`) pour débloquer le flag Fondamentaux du matériel.",
      },
    },
  },
  "modul-1": {
    title: "Domaines, adresses IP, DNS et IP partagée",
    subtitle: "DNS 1.1.1.1, erreur Cloudflare 1003, en-tête HTTP Host et alerte TLS « Non sécurisé » expliqués.",
    analogy_md:
      "Le **DNS** est l'annuaire mondial d'Internet : les humains retiennent des noms comme `cyberpress.lab`, tandis que les routeurs ne composent que des **adresses IP** numériques comme `10.10.2.50`.\n\nSur les CDN modernes (comme Cloudflare), des centaines de sites partagent une même **IP partagée**. Votre navigateur envoie un **en-tête Host** qui indique au réceptionniste le site voulu. Visiter directement une IP partagée sans nom de domaine laisse le réceptionniste perplexe (`Error 1003 Direct IP Access`) et déclenche une alerte TLS `Not Secure` !",
    hints: [
      "Ouvrez le bouton vert **View Site : Comment fonctionne DNS** ou exécutez `nslookup cyberpress.lab` et `curl -i http://10.10.2.50` dans le terminal.",
      "Interrogez l'enregistrement `TXT` de `@` dans le View Site DNS, ou exécutez `dig cyberpress.lab`, pour examiner les réponses DNS et débloquer le flag !",
    ],
    quizzes: {
      "q1-1": {
        prompt: "Pourquoi la visite directe d'une IP partagée Cloudflare renvoie-t-elle souvent l'erreur 1003 ?",
        options: [
          "Parce que la RAM du navigateur est pleine",
          "Parce que sans en-tête Host ni nom de domaine, le CDN ne sait pas quel site de cette IP partagée servir",
          "Parce que le DNS ne fonctionne qu'en Wi-Fi",
        ],
        explanation: "Plusieurs domaines partagent une IP de CDN ; l'en-tête HTTP Host oriente la requête vers le bon serveur d'origine.",
      },
      "q1-2": {
        prompt: "Quel enregistrement DNS associe directement un nom de domaine à une adresse IPv4 ?",
        options: ["Enregistrement A", "Enregistrement MX", "Enregistrement TXT"],
        explanation: "Un enregistrement A associe un nom d'hôte à une adresse IPv4 (AAAA pour IPv6, MX pour les serveurs de messagerie).",
      },
    },
    flags: {
      "flag-m1-dns": {
        title: "Vérifier le DNS et l'en-tête HTTP Host",
        description: "Exécutez `nslookup cyberpress.lab` et testez le routage par en-tête Host avec `curl` pour vérifier la résolution DNS et obtenir le flag du module 1.",
      },
    },
  },
  "modul-2": {
    title: "Ports, TCP vs UDP et règles de pare-feu",
    subtitle: "Les portes de service 22, 80, 443, 2220, 23 — missions pratiques Red Team et Blue Team !",
    analogy_md:
      "Si l'**adresse IP** est l'adresse d'un immeuble, un **port** (`0–65535`) est le numéro d'une porte à l'intérieur : le port `22` pour SSH, `80` pour HTTP, `443` pour HTTPS, et des ports personnalisés comme `2220`.\n\n**TCP** utilise une **poignée de main en 3 temps** fiable (`SYN -> SYN-ACK -> ACK`), tandis qu'**UDP** envoie rapidement des paquets sans connexion (idéal pour le DNS et le streaming). Un **pare-feu** (`UFW`) est le vigile de l'immeuble : il décide quelles portes sont en `ALLOW` (vert), `DENY` (rouge) ou `LOG` (jaune).",
    hints: [
      "Exécutez `scan 10.10.2.50` dans le terminal et regardez les paquets colorés circuler sur la carte de topologie 2D !",
      "Côté Red Team : sondez le port SSH alternatif ouvert (`2220`) ou Telnet (`23`). Côté Blue Team : exécutez `ufw status`, fermez le port `23` et autorisez le port `80` !",
    ],
    quizzes: {
      "q2-1": {
        prompt: "Quel protocole effectue une poignée de main en 3 temps (SYN, SYN-ACK, ACK) pour garantir la livraison des paquets ?",
        options: ["UDP", "TCP", "ICMP"],
        explanation: "TCP garantit une livraison fiable et ordonnée grâce à sa poignée de main en 3 temps.",
      },
      "q2-2": {
        prompt: "Dans notre visualiseur de paquets 2D, que signifie un paquet ROUGE ?",
        options: [
          "Le paquet a été AUTORISÉ et est passé",
          "Le paquet a été BLOQUÉ / REJETÉ par le pare-feu",
          "Le serveur redémarre",
        ],
        explanation: "Vert = autorisé, rouge = bloqué par le pare-feu, jaune = journalisé ou signalé par l'IDS.",
      },
    },
    flags: {
      "flag-m2-red": {
        title: "Red Team : découvrir le port SSH alternatif",
        description: "Scannez `10.10.2.50` et examinez la porte SSH non standard (`2220`) pour récupérer le flag de la bannière Red Team.",
      },
      "flag-m2-blue": {
        title: "Blue Team : durcir le pare-feu du serveur",
        description: "Utilisez les commandes `ufw` pour bloquer l'ancien port Telnet `23` et rétablir le trafic web légitime sur le port `80`.",
      },
    },
  },
  "modul-3": {
    title: "HTTP, HTTPS, en-têtes et WebSockets",
    subtitle: "Codes de statut 200/301/403/404/500, cookies HttpOnly, TLS 1.3 et WebSockets en temps réel.",
    analogy_md:
      "**HTTP** est la conversation entre votre navigateur (client) et un serveur web : vous envoyez une **méthode** (`GET`, `POST`) avec des **en-têtes** et des **cookies**, et le serveur répond par un **code de statut** (`200 OK`, `403 Forbidden`, `404 Not Found`, `500 Server Error`).\n\n**HTTPS** enveloppe cette conversation dans un **chiffrement TLS 1.3**, pour que personne ne puisse l'écouter sur un Wi-Fi public. Les **WebSockets (`WSS`)** transforment la connexion (`101 Switching Protocols`) en un tunnel bidirectionnel en direct, utilisé par les terminaux web et les messageries !",
    hints: [
      "Ouvrez le bouton vert **View Site : Comment fonctionne HTTP** ou exécutez `curl -i https://cyberpress.lab/ws` dans le terminal.",
      "Examinez les en-têtes de la réponse HTTP (`Strict-Transport-Security`, `X-CyberPress-Flag`) ou envoyez `Cookie: role=admin` à `/admin` dans le View Site HTTP.",
    ],
    quizzes: {
      "q3-1": {
        prompt: "Que signifie le code de statut HTTP 403 Forbidden ?",
        options: [
          "La page n'existe pas sur le serveur",
          "Le serveur a compris la requête, mais refuse l'accès faute de droits",
          "La connexion est passée en WebSocket",
        ],
        explanation: "403 signifie un accès interdit, alors que 404 signifie que la ressource est introuvable.",
      },
      "q3-2": {
        prompt: "Pourquoi l'attribut HttpOnly protège-t-il les cookies de session ?",
        options: [
          "Il empêche le JavaScript côté client (et les attaques XSS) de lire document.cookie",
          "Il compresse le cookie de 50 %",
          "Il désactive le chiffrement HTTPS",
        ],
        explanation: "HttpOnly bloque l'accès des scripts aux cookies, ce qui réduit fortement le vol de session par XSS.",
      },
    },
    flags: {
      "flag-m3-http": {
        title: "Inspecter les en-têtes HTTP et le code WebSocket 101",
        description: "Utilisez `curl -i` sur les points d'accès HTTP et WebSocket du lab pour examiner les en-têtes de sécurité TLS et obtenir le flag du module 3.",
      },
    },
  },
  "modul-4": {
    title: "Maîtriser Chrome DevTools",
    subtitle: "Explorez en pratique les onglets Elements, Network, Console, Application, Security et les filtres Wasm.",
    analogy_md:
      "**Chrome DevTools** (`F12`) est un appareil à rayons X pour toute application web : **Elements** montre le HTML/CSS en direct, **Network** enregistre chaque appel d'API et chaque téléchargement de binaire `.wasm`, **Application** expose les cookies et le LocalStorage, et **Security** vérifie les certificats TLS.\n\nLes ingénieurs sécurité et les chasseurs de bug bounty s'en servent chaque jour pour retracer des requêtes d'API cachées, inspecter les en-têtes CSP et déboguer des modules WebAssembly côté client !",
    hints: [
      "Exécutez `devtools inspect` ou `curl -i https://cyberpress.lab/app.wasm` dans le terminal du bac à sable.",
      "Examinez la sortie simulée des en-têtes Network/Wasm pour extraire le flag DevTools du module 4.",
    ],
    quizzes: {
      "q4-1": {
        prompt: "Quel onglet de Chrome DevTools permet d'inspecter en direct les codes HTTP, les en-têtes et les téléchargements `.wasm` ?",
        options: ["Network", "Elements", "Lighthouse"],
        explanation: "L'onglet Network capture toutes les requêtes HTTP/HTTPS, les en-têtes, les corps et les chargements de binaires Wasm.",
      },
      "q4-2": {
        prompt: "Où inspecte-t-on le LocalStorage et les cookies de session dans DevTools ?",
        options: ["Console", "Application", "Performance"],
        explanation: "L'onglet Application gère les cookies, le LocalStorage, le SessionStorage et les Service Workers.",
      },
    },
    flags: {
      "flag-m4-dt": {
        title: "Rayons X DevTools et audit du binaire WASM",
        description: "Examinez le journal d'audit Network et WASM simulé dans le terminal (`devtools inspect`) pour récupérer le flag du module 4.",
      },
    },
  },
};

export function applyFrench(state: UiStateSnapshot): void {
  for (const m of state.modules) {
    const tier = TIER_FR[m.tier_num];
    if (tier) m.tier = tier;
    const fr = MODULES_FR[m.id];
    if (!fr) continue;
    m.title = fr.title;
    m.subtitle = fr.subtitle;
    m.analogy_md = fr.analogy_md;
    m.hints = fr.hints;
    for (const q of m.quizzes) {
      const tr = fr.quizzes[q.id];
      if (tr) {
        q.prompt = tr.prompt;
        q.options = tr.options;
        q.explanation = tr.explanation;
      }
    }
    for (const f of m.flags) {
      const tr = fr.flags[f.id];
      if (tr) {
        f.title = tr.title;
        f.description = tr.description;
      }
    }
  }
}
