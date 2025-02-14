'use server'

import { prisma } from '@/lib/prisma'
import type { User } from '@prisma/client'
import { createErrorResponse, createSuccessResponse } from '@/lib/error-handler'

export type UserWithSettings = User & {
  settings: {
    id: number
    initialized: boolean
    vectorDb: string
    chunkSize: number
    overlap: number
    radius: number
    ragType: string
    speechModel: string
    transcriptionModel: string
  }
}

/**
 * 获取当前用户（默认用户）
 */
export async function getCurrentUser() {
  const user = await prisma.user.findFirst({
    include: {
      settings: true
    }
  })

  return createSuccessResponse(user)
}

// create new user
export async function createUser(data: User) {
  const user = await prisma.user.create({
    data
  })
  return createSuccessResponse(user)
}
/**
 * 更新用户信息
 */
export async function updateUser({
  username,
  displayName,
  theme
}: {
  username?: string;
  displayName?: string;
  theme?: string;
}) {
  try {
    const currentUser = await getCurrentUser();
    console.log(currentUser);
    if (!currentUser) {
      return createErrorResponse('User not found');
    }

    // Only update fields that are provided
    const updateData: {
      username?: string;
      displayName?: string;
      theme?: string;
    } = {};

    if (username) updateData.username = username;
    if (displayName) updateData.displayName = displayName;
    if (theme) updateData.theme = theme;

    const user = await prisma.user.update({
      where: {
        id: currentUser.data?.id
      },
      data: updateData
    });

    return createSuccessResponse(user);
  } catch (error: any) {
    return createErrorResponse(`Failed to update user: ${error.message}`);
  }
}