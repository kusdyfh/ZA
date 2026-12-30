/** A picture imported by a component: the app's bundler gives its address. */
declare module '*.svg' {
  const image: { src: string; width: number; height: number };
  export default image;
}
