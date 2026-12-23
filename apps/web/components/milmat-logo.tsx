import Image from "next/image";
import logo from "./milmat-logo.png";

/** Logo officiel, recadré sans ses marges transparentes. */
export function MilmatLogo({ width }: { width: number }) {
  return (
    <Image
      className="milmat-logo"
      src={logo}
      alt="MILMAT Formation & Conseil"
      width={width}
      height={Math.round((width * logo.height) / logo.width)}
      loading="eager"
    />
  );
}
