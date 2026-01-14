import { createStyles } from 'antd-style';
import type { CSSProperties } from 'react';
import type { CSSInterpolation } from '@ant-design/cssinjs';

export const useStyles = createStyles(({ token, css }) => ({
  // 全局布局
  pageContainer: css`
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  `,
  mainContainer: css`
    flex: 1;
    display: flex;
  `,
  sidebarContainer: css`
    width: 260px;
    background-color: ${token.colorBgContainer};
    border-right: 1px solid ${token.colorBorder};
    padding: ${token.padding}px;
  `,
  contentContainer: css`
    flex: 1;
    background-color: ${token.colorBgContainer};
    padding: ${token.padding}px;
    overflow: auto;
  `,

  // 通用组件样式
  container: css`
    background-color: ${token.colorBgContainer};
    color: ${token.colorText};
  `,
  header: css`
    background-color: ${token.colorBgElevated};
    border-bottom: 1px solid ${token.colorBorder};
    padding: ${token.padding}px;
  `,
  content: css`
    padding: ${token.padding}px;
  `,
  footer: css`
    background-color: ${token.colorBgElevated};
    border-top: 1px solid ${token.colorBorder};
    padding: ${token.padding}px;
  `,
})); 