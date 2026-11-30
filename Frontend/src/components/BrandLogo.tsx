import { Image } from 'react-native';

const logoImage = require('../../assets/sin-kak-mark-transparent.png');

type Props = {
  size: number;
};

export function BrandLogo({ size }: Props) {
  return (
    <Image
      source={logoImage}
      accessibilityLabel="Logo de Sin K'ak'"
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  );
}
