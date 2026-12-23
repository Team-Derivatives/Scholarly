export interface ICreateChatSessionPayload {
  courseId?: string;
  title?: string;
}

export interface IListChatSessionsQuery {
  courseId?: string;
  page?: number;
  limit?: number;
}

export interface IListChatMessagesQuery {
  page?: number;
  limit?: number;
}

export interface ISendChatMessagePayload {
  message: string;
}

export interface IChatLessonSource {
  id: string;
  title: string;
  moduleId: string;
  courseId: string;
}

export interface IChatResponse {
  sessionId: string;
  userMessage: {
    id: string;
    sender: string;
    message: string;
    createdAt: Date;
  };
  aiMessage: {
    id: string;
    sender: string;
    message: string;
    createdAt: Date;
  };
  sources: IChatLessonSource[];
}
