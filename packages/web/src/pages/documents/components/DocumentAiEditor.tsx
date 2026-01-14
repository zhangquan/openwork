import { Button, Form, Input, App, Space } from 'antd';
import { useState, useEffect, useRef } from 'react';
import { AiEditor } from 'aieditor';
import 'aieditor/dist/style.css';
import styles from './DocumentAiEditor.module.css';

interface DocumentForm {
  content: string;
  fileType?: string;
  tags?: string;
}

interface DocumentAiEditorProps {
  initialValues?: {
    content?: string;
    fileType?: string;
    tags?: string;
  };
  onSubmit: (values: DocumentForm) => Promise<void>;
  submitButtonText: string;
  title: string;
  onCancel: () => void;
  isMarkdownMode: boolean;
  editable?: boolean;
}

export default function DocumentAiEditor({
  initialValues,
  onSubmit,
  submitButtonText,
  title,
  onCancel,
  isMarkdownMode,
  editable = true
}: DocumentAiEditorProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const { message } = App.useApp();
  const [content, setContent] = useState(initialValues?.content || '');
  const editorRef = useRef<HTMLDivElement>(null);
  const aiEditorInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (editorRef.current && !isMarkdownMode) {
      const aiEditor = new AiEditor({
        element: editorRef.current,
        placeholder: "Enter document content...",
        content: initialValues?.content || '',
        textSelectionBubbleMenu: {
          enable: false,
        },
        editable: editable,
        onChange: () => {
          if (aiEditorInstanceRef.current) {
            setContent(aiEditorInstanceRef.current.getHtml());
          }
        }
      });

      aiEditorInstanceRef.current = aiEditor;

      return () => {
        aiEditor.destroy();
      };
    }
  }, [isMarkdownMode, initialValues?.content, editable]);

  const onFinish = async (values: DocumentForm) => {
    setLoading(true);
    try {
      const finalValues = {
        ...values,
        content: content
      };

      await onSubmit(finalValues);
    } catch (error) {
      message.error('Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        className={styles.form}
      >
        <div className={styles.editorWrapper}>
          <div className={styles.editorContainer}>
            {isMarkdownMode ? (
              <Input.TextArea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter document content in Markdown"
                rows={15}
                className={styles.markdownEditor}
                readOnly={!editable}
              />
            ) : (
              <div 
                ref={editorRef} 
                className={styles.richEditor}
                style={{ minHeight: "400px" }}
              />
            )}
          </div>
        </div>

        {editable && (
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                {submitButtonText}
              </Button>
              <Button onClick={onCancel}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
        )}
      </Form>
    </div>
  );
} 