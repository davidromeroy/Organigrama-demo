import React from 'react';
import OrgChart from '@balkangraph/orgchart.js';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Los templates y el wrapper leen la librería desde window.OrgChart.
window.OrgChart = OrgChart;

const root = ReactDOM.createRoot(document.getElementById('root'));
// Sin StrictMode: en dev duplica mount/unmount/mount, y OrgChartCanvas crea
// una instancia de Balkan de verdad (SVG + fetch + animación de expand) en
// cada mount — el doble ciclo se ve como carga lenta + reapertura visible.
root.render(<App />);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
