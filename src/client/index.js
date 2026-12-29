import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { io } from 'socket.io-client';
import { bindSocket } from './actions/index.js';
import App from './components/App.js';
import { createAppStore } from './store.js';

const socket = io();
const store = createAppStore(socket);
bindSocket(socket, store);

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <App />
  </Provider>,
);
