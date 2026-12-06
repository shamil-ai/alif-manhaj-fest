declare module "lucide-react-native/dist/esm/icons/*" {
  import type { ForwardRefExoticComponent } from "react";
  import type { SvgProps } from "react-native-svg";

  export interface LucideIconProps extends SvgProps {
    size?: string | number;
    absoluteStrokeWidth?: boolean;
    "data-testid"?: string;
  }

  const IconComponent: ForwardRefExoticComponent<LucideIconProps>;
  export default IconComponent;
}
