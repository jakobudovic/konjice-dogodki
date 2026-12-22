import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/standard.css';
import App from './App.jsx';
import data from './data/events.json';
import './styles.css';

createRoot(document.getElementById('root')).render(<App events={data} />);
