import { io, Socket } from 'socket.io-client';

// Create a singleton socket connection
const socket: Socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000', {
  withCredentials: true,
  autoConnect: false,
});

export default socket;

export const connectSocket = (): void => {
  if (!socket.connected) {
    socket.connect();
  }
};

export const disconnectSocket = (): void => {
  if (socket.connected) {
    socket.disconnect();
  }
};

// Room events
export const createRoom = (roomData: { name: string }): Promise<any> => {
  return new Promise((resolve, reject) => {
    socket.emit('create-room', roomData, (response: any) => {
      if (response.error) {
        reject(response.error);
      } else {
        resolve(response);
      }
    });
  });
};

export const joinRoom = (roomCode: string): Promise<any> => {
  return new Promise((resolve, reject) => {
    socket.emit('join-room', roomCode, (response: any) => {
      if (response.error) {
        reject(response.error);
      } else {
        resolve(response);
      }
    });
  });
};

// Game events
export const startGame = (roomId: string): Promise<any> => {
  return new Promise((resolve, reject) => {
    socket.emit('start-game', roomId, (response: any) => {
      if (response.error) {
        reject(response.error);
      } else {
        resolve(response);
      }
    });
  });
};

// Listen to events
export const onRoomCreated = (callback: (room: any) => void): void => {
  socket.on('room-created', callback);
};

export const onRoomJoined = (callback: (room: any) => void): void => {
  socket.on('room-joined', callback);
};

export const onGameStarted = (callback: (game: any) => void): void => {
  socket.on('game-started', callback);
};
