'use client';

import { Button, Form, Input, App, Space } from 'antd';
import { Editor } from 'react-draft-wysiwyg';
import { EditorState, convertToRaw, ContentState } from 'draft-js';
import draftToHtml from 'draftjs-to-html';
import htmlToDraft from 'html-to-draftjs';
import { useState, useEffect } from 'react';
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css';
import styles from './DocumentEditor.module.css';

interface DocumentForm {
  content: string;
  fileType?: string;
  tags?: string;
}

interface DocumentEditorProps {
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
}

export default function DocumentEditor({
  initialValues,
  onSubmit,
  submitButtonText,
  title,
  onCancel,
  isMarkdownMode
}: DocumentEditorProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const { message } = App.useApp();
  const [content, setContent] = useState(initialValues?.content || '');
  const [editorState, setEditorState] = useState(() => {
    if (isMarkdownMode) {
      return EditorState.createEmpty();
    }
    const contentBlock = htmlToDraft(initialValues?.content || '');
    if (contentBlock) {
      const contentState = ContentState.createFromBlockArray(contentBlock.contentBlocks);
      return EditorState.createWithContent(contentState);
    }
    return EditorState.createEmpty();
  });

  useEffect(() => {
    if (initialValues) {
      form.setFieldsValue({
        tags: initialValues.tags,
      });
    }
  }, [initialValues, form]);

  const handleMarkdownChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    setContent(newContent);
  };

  const onEditorStateChange = (newEditorState: EditorState) => {
    setEditorState(newEditorState);
    if (!isMarkdownMode) {
      const htmlContent = draftToHtml(convertToRaw(newEditorState.getCurrentContent()));
      setContent(htmlContent);
    }
  };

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
                onChange={handleMarkdownChange}
                placeholder="Enter document content in Markdown"
                rows={15}
                className={styles.markdownEditor}
              />
            ) : (
              <div className={styles.richEditor}>
                <Editor
                  editorState={editorState}
                  onEditorStateChange={onEditorStateChange}
                  wrapperClassName={styles.wrapper}
                  editorClassName={styles.editor}
                  toolbarClassName={styles.toolbar}
                  toolbar={{
                    options: ['inline', 'blockType', 'fontSize', 'list', 'textAlign', 'link', 'embedded', 'emoji', 'image', 'remove', 'history'],
                    inline: {
                      options: ['bold', 'italic', 'underline', 'strikethrough', 'monospace', 'superscript', 'subscript'],
                    },
                    blockType: {
                      inDropdown: true,
                      options: ['Normal', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'Blockquote', 'Code'],
                    },
                    fontSize: {
                      options: [8, 9, 10, 11, 12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96],
                    },
                    list: {
                      inDropdown: true,
                      options: ['unordered', 'ordered', 'indent', 'outdent'],
                    },
                    textAlign: {
                      inDropdown: true,
                      options: ['left', 'center', 'right', 'justify'],
                    },
                    link: {
                      inDropdown: true,
                      options: ['link', 'unlink'],
                    },
                    image: {
                      uploadCallback: async (file: File) => {
                        // 这里需要实现图片上传逻辑
                        return { data: { link: URL.createObjectURL(file) } };
                      },
                      previewImage: true,
                      alt: { present: true, mandatory: false },
                    },
                    embedded: {
                      defaultSize: {
                        height: '400',
                        width: '600',
                      },
                    },
                  }}
                />
              </div>
            )}
          </div>
        </div>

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
      </Form>
    </div>
  );
} 