import daten from 'virtual:vogeldaten';
import './style.css';

// Platzhalter, bis der Startscreen steht
const titel = document.createElement('h1');
titel.textContent = 'Vogelnamen-Trainer';
const stand = document.createElement('p');
stand.textContent = `${daten.arten.length} Arten, ${daten.taxa.length} Taxa geladen`;
document.querySelector('#app')!.append(titel, stand);
