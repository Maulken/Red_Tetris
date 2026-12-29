import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import App from '../../src/client/components/App.js';
import { bindSocket } from '../../src/client/actions/index.js';
import { createAppStore } from '../../src/client/store.js';

const setup = (pathname) => {
  const handlers = {};
  const socket = {
    emit: jest.fn(),
    on: jest.fn((event, handler) => { handlers[event] = handler; }),
  };
  const store = createAppStore(socket);
  bindSocket(socket, store);
  render(<Provider store={store}><App pathname={pathname} /></Provider>);
  const ack = (event) => socket.emit.mock.calls.filter(([e]) => e === event).at(-1).at(-1);
  return { socket, store, handlers, ack };
};

const roomOf = (players, extra = {}) => ({ status: 'waiting', winner: null, players, ...extra });
const me = { name: 'bob', leader: true, alive: true, spectrum: new Array(10).fill(0) };
const other = { name: 'eve', leader: false, alive: true, spectrum: [0, 3, 0, 0, 0, 0, 0, 0, 20, 0] };

describe('App', () => {
  it('explains the url format when the location is invalid', () => {
    setup('/');
    expect(screen.getByText(/player_name/)).toBeTruthy();
  });

  it('shows a readable error and retries when the join is refused', () => {
    const { socket, ack } = setup('/room/bob');
    act(() => ack('join')({ ok: false, error: 'GAME_IN_PROGRESS' }));
    expect(screen.getByText(/already in progress/)).toBeTruthy();
    fireEvent.click(screen.getByText('Retry'));
    expect(socket.emit.mock.calls.filter(([e]) => e === 'join')).toHaveLength(2);
  });

  it('falls back to a generic message for unknown errors', () => {
    const { ack } = setup('/room/bob');
    act(() => ack('join')({ ok: false, error: 'WHATEVER' }));
    expect(screen.getByText('Unable to join the game.')).toBeTruthy();
  });

  it('lets the leader start and displays opponents', () => {
    const { socket, handlers, ack } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([me, other, { ...other, name: 'zed', alive: false }], { winner: 'eve' })));
    expect(screen.getByText('eve')).toBeTruthy();
    expect(screen.getByText('Winner: eve')).toBeTruthy();
    fireEvent.click(screen.getByText('Start game'));
    expect(socket.emit).toHaveBeenCalledWith('start', expect.any(Function));
  });

  it('shows a waiting message to non leaders and a lost connection', () => {
    const { handlers, ack } = setup('/room/eve');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([me, { ...other, name: 'eve' }])));
    expect(screen.getByText('Waiting for the leader to start.')).toBeTruthy();
    act(() => handlers.disconnect());
    expect(screen.getByText('Connection lost.')).toBeTruthy();
  });

  it('plays: renders the board, reacts to keys and gravity', () => {
    jest.useFakeTimers();
    const { socket, handlers, ack, store } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([me], { status: 'playing' })));
    act(() => handlers['game:start']({ gameId: 1, pieces: ['T', 'I', 'O', 'S', 'Z'] }));
    expect(screen.getByTestId('board').children).toHaveLength(200);
    expect(screen.getByText('Game in progress.')).toBeTruthy();

    const x0 = store.getState().game.piece.x;
    act(() => { fireEvent.keyDown(window, { key: 'ArrowLeft' }); });
    expect(store.getState().game.piece.x).toBe(x0 - 1);
    act(() => { fireEvent.keyDown(window, { key: 'ArrowRight' }); });
    act(() => { fireEvent.keyDown(window, { key: 'ArrowUp' }); });
    expect(store.getState().game.piece.rotation).toBe(1);
    act(() => { fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true }); });
    expect(store.getState().game.piece.rotation).toBe(1);
    act(() => { fireEvent.keyDown(window, { key: 'ArrowDown' }); });
    act(() => { fireEvent.keyDown(window, { key: 'a' }); });
    act(() => { jest.advanceTimersByTime(700); });
    expect(store.getState().game.piece.y).toBe(2);
    act(() => { fireEvent.keyDown(window, { key: ' ' }); });
    expect(store.getState().game.lockCount).toBe(1);
    expect(socket.emit).toHaveBeenCalledWith('spectrum', expect.any(Array));
    expect(screen.getByTestId('next').children.length).toBeGreaterThan(0);

    act(() => handlers.penalty(20));
    expect(screen.getByText('You are out. Waiting for the end.')).toBeTruthy();
    jest.useRealTimers();
  });

  it('counts down three seconds before the first piece, with keys disabled', () => {
    jest.useFakeTimers();
    const { handlers, ack, store } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([me], { status: 'playing' })));
    act(() => handlers['game:start']({ gameId: 1, pieces: ['T', 'I', 'O', 'S', 'Z'], countdown: 3 }));
    ['3', '2', '1'].forEach((digit) => {
      expect(screen.getByRole('timer').textContent).toBe(digit);
      expect(screen.getByText('Get ready!')).toBeTruthy();
      act(() => { fireEvent.keyDown(window, { key: ' ' }); });
      expect(store.getState().game).toMatchObject({ running: false, piece: null, lockCount: 0 });
      act(() => { jest.advanceTimersByTime(1000); });
    });
    expect(screen.queryByRole('timer')).toBeNull();
    expect(store.getState().game).toMatchObject({ running: true, piece: { type: 'T', y: 0 } });
    jest.useRealTimers();
  });

  it('cancels the countdown when the game ends before it is over', () => {
    jest.useFakeTimers();
    const { handlers, ack, store } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['game:start']({ gameId: 1, pieces: ['T'], countdown: 3 }));
    act(() => handlers['game:over']({ winner: 'bob' }));
    act(() => { jest.advanceTimersByTime(5000); });
    expect(screen.queryByRole('timer')).toBeNull();
    expect(store.getState().game).toMatchObject({ running: false, piece: null });
    jest.useRealTimers();
  });

  it('offers to end a running game to the leader only', () => {
    const { socket, handlers, ack } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([me, other])));
    expect(screen.queryByText('End game')).toBeNull();
    act(() => handlers['room:state'](roomOf([me, other], { status: 'playing' })));
    fireEvent.click(screen.getByText('End game'));
    expect(socket.emit).toHaveBeenCalledWith('stop');
    act(() => handlers['room:state'](
      roomOf([{ ...me, leader: false }, { ...other, leader: true }], { status: 'playing' }),
    ));
    expect(screen.queryByText('End game')).toBeNull();
  });

  it('shows the seats taken and explains a full room', () => {
    const { handlers, ack } = setup('/room/bob');
    act(() => handlers['room:state'](roomOf([me, other], { maxPlayers: 4 })));
    expect(screen.getByText('Players: 2/4')).toBeTruthy();
    act(() => ack('join')({ ok: false, error: 'ROOM_FULL' }));
    expect(screen.getByText(/room is full/)).toBeTruthy();
  });

  it('shows my score and the score of the opponents', () => {
    const { handlers, ack } = setup('/room/bob');
    expect(screen.getByTestId('score').textContent).toBe('0');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([{ ...me, score: 400, lines: 3 }, { ...other, score: 100, lines: 1 }])));
    expect(screen.getByTestId('score').textContent).toBe('400');
    expect(screen.getByText('Lines: 3')).toBeTruthy();
    expect(screen.getByText('100 pts')).toBeTruthy();
  });

  it('lets the leader pick the mode and shows it to the others', () => {
    const { socket, handlers, ack } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['room:state'](roomOf([me, other], { mode: 'classic' })));
    fireEvent.change(screen.getByLabelText('Choose a mode'), { target: { value: 'gravity' } });
    expect(socket.emit).toHaveBeenCalledWith('mode', 'gravity');
    act(() => handlers['room:state'](roomOf([{ ...me, leader: false }], { mode: 'gravity' })));
    expect(screen.queryByLabelText('Choose a mode')).toBeNull();
    expect(screen.getByText('Heavy gravity')).toBeTruthy();
  });

  it('hides the pile in invisible mode, then reveals it at the end', () => {
    const { handlers, ack } = setup('/room/bob');
    const filled = () => screen.getByTestId('board').querySelectorAll('.cell:not(.cell-empty)').length;
    act(() => ack('join')({ ok: true }));
    act(() => handlers['game:start']({ gameId: 1, pieces: ['O', 'O', 'O', 'O', 'O'], mode: 'invisible' }));
    act(() => { fireEvent.keyDown(window, { key: ' ' }); });
    expect(filled()).toBe(4);
    act(() => handlers.penalty(1));
    expect(filled()).toBe(14);
    act(() => handlers['game:over']({ winner: null }));
    expect(filled()).toBe(18);
  });

  it('falls faster in heavy gravity mode', () => {
    jest.useFakeTimers();
    const { handlers, ack, store } = setup('/room/bob');
    act(() => ack('join')({ ok: true }));
    act(() => handlers['game:start']({ gameId: 1, pieces: ['O', 'O', 'O', 'O', 'O'], mode: 'gravity' }));
    act(() => { jest.advanceTimersByTime(1000); });
    expect(store.getState().game.piece.y).toBe(5);
    jest.useRealTimers();
  });
});
