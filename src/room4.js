// Additional walk-in shops. Each entry creates only the currently visited room.
import {digitalRooms} from './room4-digital.js'
import {marketRooms} from './room4-market.js'
import {fashionRooms} from './room4-fashion.js'
import {beautyRooms} from './room4-beauty.js'
import {pastryRooms} from './room4-bonbon.js'
import {furnitureRooms} from './room4-matis.js'

export const additions=[...digitalRooms,...marketRooms,...fashionRooms,...beautyRooms,...pastryRooms,...furnitureRooms]
