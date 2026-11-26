//TODO: the backend isn't built yet. Like user-service.ts, setting VITE_API_URL in a .env.local file switches these
//functions over to the real endpoints, and leaving it unset uses the mock below.
//Expected API (everything except GET requires the auth token as a Bearer header):
//  GET    {VITE_API_URL}/api/recipes/:recipeId/comments                                ->  RecipeComment[] (newest first)
//  POST   {VITE_API_URL}/api/recipes/:recipeId/comments              body: { body }   ->  RecipeComment
//  PATCH  {VITE_API_URL}/api/recipes/:recipeId/comments/:commentId   body: { body }   ->  RecipeComment
//  DELETE {VITE_API_URL}/api/recipes/:recipeId/comments/:commentId                     ->  204 No Content
//The API should work out the author from the token, and only let them edit or delete their own comments.
//If the backend team picks different routes or field names, this file is the only place that needs to change.

import { getStoredUser } from '@/auth'

export interface RecipeComment {
  id: string
  recipeId: string
  authorId: string
  authorName: string
  authorAvatarUrl?: string
  body: string
  //ISO date strings, updatedAt is only set once the comment has been edited
  createdAt: string
  updatedAt?: string
}

const API_URL = import.meta.env.VITE_API_URL as string | undefined

const commentsPath = (recipeId: string, commentId?: string) =>
  `/api/recipes/${encodeURIComponent(recipeId)}/comments` +
  (commentId ? `/${encodeURIComponent(commentId)}` : '')

const request = async <T>(path: string, init: RequestInit = {}, token?: string): Promise<T> => {
  const response = await fetch(API_URL + path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  })

  //try to pull an error message out of the response, otherwise fall back to a generic one
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(data?.message ?? 'Something went wrong, please try again.')
  }

  //DELETE comes back empty, so there's nothing to parse
  return response.status === 204 ? (undefined as T) : response.json()
}

//fake backend so comments can be used before the API exists - remove once the API is live
//every recipe's comments are kept in localStorage under one key, e.g. { "1": [comment, comment] }
export const MOCK_COMMENTS_KEY = 'recipe.comments'

const readMockComments = (): Record<string, RecipeComment[]> =>
  JSON.parse(localStorage.getItem(MOCK_COMMENTS_KEY) ?? '{}')

const writeMockComments = (recipeId: string, comments: RecipeComment[]) =>
  localStorage.setItem(
    MOCK_COMMENTS_KEY,
    JSON.stringify({ ...readMockComments(), [recipeId]: comments }),
  )

const mockDelay = () => new Promise((resolve) => setTimeout(resolve, 500))

//the real API gets the author from the token, the mock has to look at who is signed in instead
const mockAuthor = () => {
  const user = getStoredUser()
  if (!user) throw new Error('You need to be signed in to do that.')
  return user
}

//finds a comment and checks it belongs to whoever is signed in, like the API would
const findOwnMockComment = (recipeId: string, commentId: string) => {
  const comments = readMockComments()[recipeId] ?? []
  const comment = comments.find((c) => c.id === commentId)
  if (!comment) throw new Error('That comment no longer exists.')
  if (comment.authorId !== mockAuthor().id)
    throw new Error('You can only change your own comments.')
  return comments
}

const mockGetComments = async (recipeId: string) => {
  await mockDelay()
  return readMockComments()[recipeId] ?? []
}

const mockCreateComment = async (recipeId: string, body: string) => {
  await mockDelay()
  const author = mockAuthor()
  const comment: RecipeComment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    recipeId,
    authorId: author.id,
    //people who signed up without a name get the start of their email instead
    authorName: author.name || author.email.split('@')[0] || 'Anonymous',
    authorAvatarUrl: author.avatarUrl,
    body,
    createdAt: new Date().toISOString(),
  }
  writeMockComments(recipeId, [comment, ...(readMockComments()[recipeId] ?? [])])
  return comment
}

const mockUpdateComment = async (recipeId: string, commentId: string, body: string) => {
  await mockDelay()
  const comments = findOwnMockComment(recipeId, commentId).map((c) =>
    c.id === commentId ? { ...c, body, updatedAt: new Date().toISOString() } : c,
  )
  writeMockComments(recipeId, comments)
  return comments.find((c) => c.id === commentId)!
}

const mockDeleteComment = async (recipeId: string, commentId: string) => {
  await mockDelay()
  const comments = findOwnMockComment(recipeId, commentId)
  writeMockComments(
    recipeId,
    comments.filter((c) => c.id !== commentId),
  )
}

export const getComments = (recipeId: string) =>
  API_URL ? request<RecipeComment[]>(commentsPath(recipeId)) : mockGetComments(recipeId)

export const createComment = (token: string, recipeId: string, body: string) =>
  API_URL
    ? request<RecipeComment>(
        commentsPath(recipeId),
        { method: 'POST', body: JSON.stringify({ body }) },
        token,
      )
    : mockCreateComment(recipeId, body)

export const updateComment = (token: string, recipeId: string, commentId: string, body: string) =>
  API_URL
    ? request<RecipeComment>(
        commentsPath(recipeId, commentId),
        { method: 'PATCH', body: JSON.stringify({ body }) },
        token,
      )
    : mockUpdateComment(recipeId, commentId, body)

export const deleteComment = (token: string, recipeId: string, commentId: string) =>
  API_URL
    ? request<void>(commentsPath(recipeId, commentId), { method: 'DELETE' }, token)
    : mockDeleteComment(recipeId, commentId)
