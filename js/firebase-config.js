// Configuração e inicialização do Firebase (Compat) - Ruínas Bengasi Airsoft
const firebaseConfig = {
  apiKey: "AIzaSyAnNfQeuAJHgoiyVQrTK2kNA0Z6iCx3x1g",
  authDomain: "ruinas-bengasi.firebaseapp.com",
  projectId: "ruinas-bengasi",
  storageBucket: "ruinas-bengasi.firebasestorage.app",
  messagingSenderId: "51769928058",
  appId: "1:51769928058:web:6af91ccef2650979730ec3"
};

let app;
let auth;
let db;

try {
  app = firebase.apps && firebase.apps.length > 0
    ? firebase.app()
    : firebase.initializeApp(firebaseConfig);

  auth = firebase.auth();
  db = firebase.firestore();
} catch (err) {
  console.error("Erro ao inicializar o Firebase:", err);
}

window.BENGASI_CONFIG = {
  campoNome: "Ruínas Bengasi Airsoft",
  endereco: "379 R. Aurélio Pôrto",
  mapsUrl: "https://maps.app.goo.gl/DkrcT6CKiss73kH17",
  chavePix: "67.244.853/0001-40",
  bancoPix: "Mercado Pago",
  favorecidoPix: "LEANDRO FORTUNA",
  whatsappAdm: "555185435481",
  vagasPmc: 26,
  vagasExercito: 25,
  logoPath: "images/logob.png",
  bannerVideoPath: "videos/banner-bengasi.mp4",
  bannerSharePath: "images/banner-share.jpg"
};
