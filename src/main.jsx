import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { wakeYagcc } from './services/yagcc.js';
import './styles.css';

wakeYagcc();
createRoot(document.getElementById('root')).render(<App />);
