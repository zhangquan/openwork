import { prisma } from '../lib/prisma';
import { IMessage } from '../types/conversation';

export class MessageService {
  /**
   * 创建新消息
   */
  async create(data: Pick<IMessage, 'role' | 'content' | 'conversationId'>) {
    return prisma.message.create({
      data,
    });
  }

  /**
   * 获取会话的所有消息
   */
  async findByConversationId(conversationId: number) {
    return prisma.message.findMany({
      where: { conversationId },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  /**
   * 获取单条消息
   */
  async findById(id: number) {
    return prisma.message.findUnique({
      where: { id },
    });
  }

  /**
   * 更新消息
   */
  async update(id: number, data: Partial<IMessage>) {
    return prisma.message.update({
      where: { id },
      data,
    });
  }

  /**
   * 删除消息
   */
  async delete(id: number) {
    return prisma.message.delete({
      where: { id },
    });
  }
} 