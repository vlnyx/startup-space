import { useEffect, useState } from "react";
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/authStore";
import type { OnlineUserDto } from "@/types/models";

interface WorkspaceChangedPayload {
  entity: string;
}

export function useWorkspaceRealtime(workspaceId?: string) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUserDto[]>([]);

  useEffect(() => {
    if (!workspaceId || !user || !accessToken) {
      setOnlineUsers([]);
      return;
    }

    let isDisposed = false;

    const connection = new HubConnectionBuilder()
      .withUrl("/hubs/workspace", {
        accessTokenFactory: () => useAuthStore.getState().accessToken ?? "",
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on("WorkspaceChanged", (payload: WorkspaceChangedPayload) => {
      if (payload?.entity) {
        queryClient.invalidateQueries({ queryKey: [payload.entity, workspaceId] });
      }
      if (payload?.entity === "tasks") {
        queryClient.invalidateQueries({ queryKey: ["milestones", workspaceId] });
        queryClient.invalidateQueries({ queryKey: ["task-comments", workspaceId] });
      }
      queryClient.invalidateQueries({ queryKey: ["overview", workspaceId] });
    });

    connection.on("PresenceChanged", (users: OnlineUserDto[]) => {
      if (!isDisposed) {
        setOnlineUsers(users);
      }
    });

    connection.onreconnected(() => {
      if (!isDisposed && connection.state === HubConnectionState.Connected) {
        connection.invoke("JoinWorkspace", workspaceId, user.fullName).catch(() => {});
      }
    });

    connection
      .start()
      .then(() => {
        if (!isDisposed && connection.state === HubConnectionState.Connected) {
          return connection.invoke("JoinWorkspace", workspaceId, user.fullName);
        }
      })
      .catch(() => {});

    return () => {
      isDisposed = true;
      if (connection.state === HubConnectionState.Connected) {
        connection
          .invoke("LeaveWorkspace", workspaceId)
          .catch(() => {})
          .finally(() => {
            connection.stop().catch(() => {});
          });
      } else {
        connection.stop().catch(() => {});
      }
    };
  }, [workspaceId, user, accessToken, queryClient]);

  return { onlineUsers };
}