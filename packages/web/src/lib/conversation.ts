import { API_CONFIG } from '../config/api';

export interface Conversation {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export async function getConversations() {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations`);
    if (!response.ok) {
      throw new Error('Failed to fetch conversations');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return { success: false, error: 'Failed to fetch conversations' };
  }
}

export async function updateConversation(id: number, data: { name: string }) {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error('Failed to update conversation');
    }
    return await response.json();
  } catch (error) {
    console.error('Error updating conversation:', error);
    return { success: false, error: 'Failed to update conversation' };
  }
}

export async function deleteConversation(id: number) {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error('Failed to delete conversation');
    }
    return await response.json();
  } catch (error) {
    console.error('Error deleting conversation:', error);
    return { success: false, error: 'Failed to delete conversation' };
  }
}

export async function createConversation(data: { name?: string }) {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/api/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error('Failed to create conversation');
    }
    return await response.json();
  } catch (error) {
    console.error('Error creating conversation:', error);
    return { success: false, error: 'Failed to create conversation' };
  }
} 