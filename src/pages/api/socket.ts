import { NextApiRequest, NextApiResponse } from "next";
import { Server as NetServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { Socket } from "net";
import { setSocketServer } from "@/lib/socket";

export type NextApiResponseServerIO = NextApiResponse & {
  socket: Socket & {
    server: NetServer & {
      io: SocketIOServer;
    };
  };
};

export const config = {
  api: {
    bodyParser: false,
  },
};

const ioHandler = (req: NextApiRequest, res: NextApiResponseServerIO) => {
  if (!res.socket.server.io) {
    console.log("*First use, starting socket.io");
    const httpServer: NetServer = res.socket.server as unknown as NetServer;
    const io = new SocketIOServer(httpServer, {
      path: "/api/socket",
      addTrailingSlash: false,
    });
    res.socket.server.io = io;
    setSocketServer(io);

    io.on("connection", (socket) => {
      console.log("Client connected:", socket.id);

      socket.on("join-test", (testId: string) => {
        socket.join(`test-${testId}`);
        console.log(`Socket ${socket.id} joined test-${testId}`);
      });
    });
  }

  // If this is a plain request to initialize the route (no Socket.IO engine query params),
  // return a simple 200. Socket.IO's engine requests include `?EIO=...`.
  if (typeof req.query.EIO !== "string") {
    res.status(200).json({ ok: true, socket: "ready" });
    return;
  }

  // Delegate the request to Socket.IO's underlying engine. This prevents 400s on
  // polling requests like /api/socket/?EIO=4&transport=polling
  const io = res.socket.server.io;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (io as any).engine.handleRequest(req, res);
};

export default ioHandler;
