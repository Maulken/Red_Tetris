const path = require('path');
const MinimizerPlugin = require('minimizer-webpack-plugin');

module.exports = (env, argv) => {
  const isDev = argv.mode === 'development';
  return {
    mode: isDev ? 'development' : 'production',
    entry: './src/client/index.js',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'bundle.js',
    },
    module: {
      rules: [{
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              '@babel/preset-env',
              ['@babel/preset-react', { runtime: 'automatic', development: process.env.NODE_ENV === 'development' }],
            ],
          },
        },
      }],
    },
    resolve: { extensions: ['.js'] },
    // webpack 5.114's built-in minifier breaks React 19: nothing renders and no error
    // is reported. Terser minifies the same code correctly.
    optimization: {
      minimizer: [new MinimizerPlugin({ minify: MinimizerPlugin.terserMinify })],
    },
    performance: {
      maxAssetSize: 300000,
      maxEntrypointSize: 300000,
    },
  };
};
