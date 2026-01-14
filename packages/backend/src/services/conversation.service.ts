import { prisma } from '../lib/prisma';
import { IConversation, IMessage } from '../types/conversation';

export class ConversationService {
  /**
   * 创建新会话
   */
  async create(data: Pick<IConversation, 'name'>) {
    return prisma.conversation.create({
      data: {
        name: data.name,
      },
    });
  }

  /**
   * 获取会话列表
   */
  async findAll() {
    return prisma.conversation.findMany({
      include: {
        messages: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });
  }

  /**
   * 获取单个会话及其消息
   */
  async findById(id: string) {
    return prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: true,
      },
    });
  }

  /**
   * 更新会话
   */
  async update(id: string, data: Partial<IConversation>) {
    return prisma.conversation.update({
      where: { id },
      data,
    });
  }

  /**
   * 删除会话
   */
  async delete(id: string) {
    return prisma.conversation.delete({
      where: { id },
    });
  }

  /**
   * 添加消息到会话
   */
  async addMessage(conversationId: string, message: Pick<IMessage, 'role' | 'content'>) {
    return prisma.message.create({
      data: {
        ...message,
        conversationId,
      },
    });
  }
} 