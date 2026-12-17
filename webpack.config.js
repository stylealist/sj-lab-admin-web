const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  entry: "./src/index.js",
  output: {
    path: path.resolve(__dirname, "build"),
    filename: "bundle.js",
    chunkFilename: "[name].js",
    // 운영은 sj-lab.co.kr/admin/ 하위에서 서빙되므로 상대 경로로 뽑는다.
    publicPath: "",
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
        },
      },
    ],
  },
  resolve: {
    extensions: [".js", ".jsx"],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./public/index.html",
      favicon: "./public/favicon.svg",
    }),
  ],
  devServer: {
    static: {
      directory: path.join(__dirname, "public"),
    },
    port: 4300,
    open: true,
    hot: true,
    historyApiFallback: true,
    // 로컬에서는 API 호출을 게이트웨이(8100)로 넘긴다(sj-lab-estate-web 과 같은 방식).
    // 관리자 서버(sj-lab-admin)를 직접 가리킬 때는 ADMIN_PROXY_TARGET=http://localhost:8130 npm start
    proxy: {
      "/admin": {
        target: process.env.ADMIN_PROXY_TARGET || "http://localhost:8100",
        changeOrigin: true,
        onProxyReq: (proxyReq) => proxyReq.removeHeader("origin"),
      },
    },
  },
  mode: "development",
};
