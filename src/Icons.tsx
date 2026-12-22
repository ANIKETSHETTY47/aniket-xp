import { sprite2D } from './sprites'
export function Icon({ id, size = 18 }: { id: string; size?: number }) {
  return <img className="sprite" width={size} height={size} src={sprite2D(id)} alt="" />
}
