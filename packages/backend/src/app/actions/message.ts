'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { IMessage, MessageStatus } from '@/types/conversation';



export async function getMessages(conversationId: string) {
  try {
    const messages = await prisma.message.findMany({
      where: {
        conversationId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // 转换日期为字符串并确保 role 类型正确
    const formattedMessages: IMessage[] = messages.map(msg => ({
      id: msg.id,
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
      createdAt: msg.createdAt,
      status:MessageStatus.Completed
    }));

    return { data: formattedMessages };
  } catch (error) {
    return { error: '获取消息失败' };
  }
}

export async function createMessage(
  conversationId: string, 
  content: string, 
  role: 'user' | 'assistant'
) {
  try {
    const message = await prisma.message.create({
      data: {
        content,
        role,
        conversationId,
      },
    });
    revalidatePath(`/chat/${conversationId}`);
    return { 
      data: {
        id: message.id,
        role: message.role as 'user' | 'assistant',
        content: message.content,
        createdAt: message.createdAt,
        status: MessageStatus.Completed
      }
    };
  } catch (error) {
    console.error(error);
    return { error: '发送消息失败' };
  }
} 