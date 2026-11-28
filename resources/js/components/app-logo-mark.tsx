import { type SVGAttributes } from 'react';

/**
 * The red cross mark of the IT-Hunt logo (design-rules §3.3 / decision Q2):
 * shown alone when the sidebar is collapsed. Brand red is theme-independent.
 */
export default function AppLogoMark(props: SVGAttributes<SVGElement>) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 37 45" fill="none" {...props}>
            <path d="M15.8722 4.17526H20.5405V17.165L18.2064 19.4845L15.8722 17.165V4.17526Z" fill="#FB3D46" />
            <path d="M20.5405 40.3608H15.8722V27.3711L18.2064 25.0515L20.5405 27.3711V40.3608Z" fill="#FB3D46" />
            <path d="M2.04058e-07 24.5876L0 19.9485H13.0713L15.4054 22.268L13.0713 24.5876H2.04058e-07Z" fill="#FB3D46" />
            <path d="M36.8796 19.9485V24.5876H23.8083L21.4742 22.268L23.8083 19.9485H36.8796Z" fill="#FB3D46" />
        </svg>
    );
}
