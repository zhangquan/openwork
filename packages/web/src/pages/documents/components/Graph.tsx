'use client';

import { useEffect, useState } from 'react';
import { getGraphData } from '../../actions/graph';
import { App } from 'antd';
import { ErrorCodes } from '@/lib/response-handler';

export default function Graph() {
  const [data, setData] = useState(null);
  const { message } = App.useApp();

  useEffect(() => {
    async function fetchData() {
      const result = await getGraphData();
      if (result.success) {
        setData(result.data);
      } else {
        // 根据错误代码显示不同的错误消息
        switch(result.code) {
          case ErrorCodes.RPC_ERROR:
            message.error('无法连接到知识图谱服务');
            break;
          case ErrorCodes.NETWORK_ERROR:
            message.error('网络连接错误');
            break;
          default:
            message.error(result.error || '获取图谱数据失败');
        }
      }
    }

    fetchData();
  }, [message]);

  if (!data) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      {/* 渲染图谱数据 */}
    </div>
  );
} 