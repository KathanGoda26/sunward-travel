import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { createTravelClient } from '@sunward/shared'
import type { WorkspaceStorage } from '@sunward/shared/react'
import type { ImageSourcePropType } from 'react-native'
import type { ImageName } from '@sunward/shared'

const defaultHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1'
export const client = createTravelClient(process.env.EXPO_PUBLIC_API_URL || 'http://' + defaultHost + ':4000/api')
const workspaceKey = 'sunward.workspace'
export const storage: WorkspaceStorage = {
  read: () => SecureStore.getItemAsync(workspaceKey),
  async write(key) {
    if (key) await SecureStore.setItemAsync(workspaceKey, key)
    else await SecureStore.deleteItemAsync(workspaceKey)
  },
}

export const hero = require('../../../packages/shared/assets/hero.jpg') as ImageSourcePropType
export const photos: Record<ImageName, ImageSourcePropType> = {
  solhara: require('../../../packages/shared/assets/solhara.jpg'),
  neralune: require('../../../packages/shared/assets/neralune.jpg'),
  alto: require('../../../packages/shared/assets/alto.jpg'),
  emberwick: require('../../../packages/shared/assets/emberwick.jpg'),
}
